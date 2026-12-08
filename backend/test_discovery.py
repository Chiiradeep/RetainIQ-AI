import asyncio
import csv
import io
import json
import unittest

from fastapi import HTTPException
from starlette.requests import Request

from discovery_api import (get_schema, detect_mapping, validate_mapping,
                           analyze_dataset, apply_safe_cleaning, prepare_dataset)
from discovery_predict_api import calculate_predictions, calculate_custom_explanation
from discovery_retention_api import (calculate_campaign, calculate_action_plan,
                                     uploaded_campaign, uploaded_strategy)
from server import app


def fixture(labels=True):
    schema = get_schema()
    rows = []
    for index, tenure in enumerate((0, 18, 48)):
        row = {f['name']: str(f['default']) for f in schema}
        row.update(customerID=f'TEST-{index}', tenure=str(tenure),
                   MonthlyCharges=str(60+index*10), TotalCharges=str(tenure*(60+index*10)))
        if labels:
            row['Churn'] = 'Yes' if index == 1 else 'No'
        rows.append(row)
    columns = list(rows[0])
    return columns, rows, schema, detect_mapping(columns, schema)


def report(columns, rows, schema, mapping):
    return analyze_dataset(columns, rows, mapping, schema)


def request_for(columns, rows):
    stream = io.StringIO()
    writer = csv.DictWriter(stream, fieldnames=columns)
    writer.writeheader(); writer.writerows(rows)
    async def receive():
        return {'type':'http.request','body':stream.getvalue().encode('utf-8'),'more_body':False}
    return Request({'type':'http','method':'POST','path':'/','headers':[]}, receive)


class DiscoveryTests(unittest.TestCase):
    def setUp(self):
        self.columns, self.rows, self.schema, self.mapping = fixture()
        self.validation = report(self.columns,self.rows,self.schema,self.mapping)

    def test_01_routes(self):
        paths = app.openapi()['paths']
        for route in ('validate','predict','explain/{row_index}','campaign','strategy/{row_index}'):
            self.assertIn('post', paths['/api/discovery/'+route])

    def test_02_valid_schema(self):
        self.assertTrue(self.validation['prediction_ready'])
        self.assertEqual(self.validation['matched_features'],len(self.schema))

    def test_03_aliases(self):
        cols = ['monthly_bill' if c=='MonthlyCharges' else c for c in self.columns]
        self.assertEqual(detect_mapping(cols,self.schema)['MonthlyCharges'],'monthly_bill')

    def test_04_missing_feature(self):
        mapping = {**self.mapping,'TechSupport':None}
        self.assertFalse(report(self.columns,self.rows,self.schema,mapping)['prediction_ready'])

    def test_05_duplicate_mapping(self):
        mapping = {**self.mapping,'TotalCharges':self.mapping['MonthlyCharges']}
        with self.assertRaises(HTTPException):
            validate_mapping(mapping,self.columns,self.schema)

    def test_06_invalid_value(self):
        self.rows[0]['MonthlyCharges']='-1'
        self.assertFalse(report(self.columns,self.rows,self.schema,self.mapping)['prediction_ready'])

    def test_07_safe_cleaning(self):
        self.rows[0]['TotalCharges']=''
        self.assertFalse(report(self.columns,self.rows,self.schema,self.mapping)['prediction_ready'])
        cleaned,n = apply_safe_cleaning(self.rows,self.mapping,True)
        self.assertEqual(n,1)
        self.assertEqual(self.rows[0]['TotalCharges'],'')
        self.assertTrue(report(self.columns,cleaned,self.schema,self.mapping)['prediction_ready'])

    def test_08_positive_tenure_missing(self):
        self.rows[1]['TotalCharges']=''
        cleaned,n = apply_safe_cleaning(self.rows,self.mapping,True)
        self.assertEqual(n,0)
        self.assertFalse(report(self.columns,cleaned,self.schema,self.mapping)['prediction_ready'])

    def test_09_duplicate_ids(self):
        self.rows[1]['customerID']=self.rows[0]['customerID']
        self.assertFalse(report(self.columns,self.rows,self.schema,self.mapping)['prediction_ready'])

    def test_10_batch_predictions(self):
        result = calculate_predictions(self.rows,self.schema,self.validation)
        self.assertEqual(len(result['customers']),3)
        self.assertEqual(sum(x['customers'] for x in result['summary']['risk_distribution']),3)
        for c in result['customers']:
            self.assertTrue(0<=c['churn_probability']<=100)
            self.assertAlmostEqual(c['weighted_exposure'],c['monthly_charge']*c['churn_probability']/100,delta=.02)
        self.assertIsNotNone(result['evaluation'])

    def test_11_unlabeled_predictions(self):
        c,r,s,m=fixture(False)
        result=calculate_predictions(r,s,report(c,r,s,m))
        self.assertIsNone(result['evaluation'])
        self.assertIsNone(result['summary']['observed_churn_rate'])

    def test_12_campaign_excludes_churned(self):
        result=calculate_campaign(self.rows,self.schema,self.validation,'All','All',50)
        self.assertEqual(result['excluded_churned'],1)
        self.assertEqual(result['selected_customers'],2)
        self.assertTrue(all(c['actual_churn']=='No' and c['recommendations'] for c in result['customers']))
        self.assertEqual(sum(g['customers'] for g in result['strategies']),2)
        self.assertAlmostEqual(sum(c['weighted_exposure'] for c in result['customers']),result['weighted_exposure'],places=2)

    def test_13_campaign_limit_order(self):
        all_rows=calculate_campaign(self.rows,self.schema,self.validation,'All','All',50)['customers']
        limited=calculate_campaign(self.rows,self.schema,self.validation,'All','All',1)['customers']
        self.assertEqual(limited,all_rows[:1])
        self.assertEqual([c['weighted_exposure'] for c in all_rows],sorted([c['weighted_exposure'] for c in all_rows],reverse=True))

    def test_14_campaign_filter(self):
        result=calculate_campaign(self.rows,self.schema,self.validation,'High','All',50)
        self.assertTrue(all(c['risk_level']=='High' for c in result['customers']))
        empty=calculate_campaign(self.rows,self.schema,self.validation,'All','nonexistent',50)
        self.assertEqual(empty['selected_customers'],0)
        self.assertIsNone(empty['average_churn_score'])

    def test_15_custom_shap(self):
        detail=calculate_custom_explanation(self.rows,self.schema,self.validation,0)['explanation']
        self.assertLessEqual(abs(detail['additivity_error']),.01)
        self.assertEqual(len(detail['contributions']),len(self.schema))

    def test_16_shap_strategy(self):
        result=calculate_action_plan(self.rows,self.schema,self.validation,0)
        self.assertEqual(result['customer']['row_index'],0)
        self.assertEqual(result['customer']['customer_id'],'TEST-0')
        self.assertTrue(result['recommendations'])
        self.assertAlmostEqual(result['customer']['churn_probability'],result['explanation']['explained_probability'],delta=.05)

    def test_17_churned_strategy_rejected(self):
        with self.assertRaises(HTTPException) as cm:
            calculate_action_plan(self.rows,self.schema,self.validation,1)
        self.assertEqual(cm.exception.status_code,422)

    def test_18_unknown_row(self):
        with self.assertRaises(HTTPException) as cm:
            calculate_action_plan(self.rows,self.schema,self.validation,999)
        self.assertEqual(cm.exception.status_code,404)

    def test_19_unconfirmed_request(self):
        with self.assertRaises(HTTPException) as cm:
            asyncio.run(uploaded_campaign(request_for(self.columns,self.rows),confirmed=False,limit=50))
        self.assertEqual(cm.exception.status_code,422)

    def test_20_request_pipeline(self):
        result=asyncio.run(uploaded_campaign(request_for(self.columns,self.rows),mapping=json.dumps(self.mapping),confirmed=True,risk='All',limit=50))
        self.assertEqual(result['selected_customers'],2)
        self.assertEqual(result['excluded_churned'],1)

    def test_21_dataset_isolation(self):
        first=asyncio.run(uploaded_campaign(request_for(self.columns,self.rows),confirmed=True,risk='All',limit=50))
        other=[{**r,'customerID':'OTHER-'+str(i)} for i,r in enumerate(self.rows)]
        second=asyncio.run(uploaded_campaign(request_for(self.columns,other),confirmed=True,risk='All',limit=50))
        self.assertTrue(all(c['customer_id'].startswith('TEST-') for c in first['customers']))
        self.assertTrue(all(c['customer_id'].startswith('OTHER-') for c in second['customers']))


if __name__=='__main__':
    unittest.main(verbosity=2)
