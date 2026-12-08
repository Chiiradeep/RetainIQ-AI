
import unittest
import sys

from fastapi import HTTPException

from main import (
    health,
    overview,
    analytics,
    data_quality
)

from ml_api import (
    load_report,
    PredictionRequest,
    predict
)

from explain_api import (
    explanation_info,
    explain_customer,
    global_explanation
)

from risk_api import (
    calculate_customer_risk,
    risk_dashboard
)

from dashboard_api import (
    executive_dashboard
)

from retention_api import (
    campaign,
    customer_strategy
)

from server import app


RUN_GLOBAL_SHAP = (
    "--global-shap" in sys.argv
)

if RUN_GLOBAL_SHAP:

    sys.argv.remove("--global-shap")


class TestRetainIQ(unittest.TestCase):


    # =====================================
    # BACKEND AND ROUTER TESTS
    # =====================================

    def test_01_backend_health(self):

        result = health()

        self.assertEqual(

            result["status"],

            "healthy"

        )


    
    def test_02_api_routes(self):

        routes = set(
            app.openapi()["paths"].keys()
        )

        expected = [
            "/api/overview",
            "/api/analytics",
            "/api/ml/performance",
            "/api/ml/predict",
            "/api/explain/global",
            "/api/explain/customer",
            "/api/risk/dashboard",
            "/api/dashboard/executive",
            "/api/retention/campaign",
            "/api/retention/customer/{customer_id}"
        ]

        for path in expected:

            self.assertIn(
                path,
                routes,
                f"Missing API route: {path}"
            )



    # =====================================
    # EXPLORATORY DATA ANALYSIS
    # =====================================

    def test_03_overview_counts(self):

        result = overview()

        self.assertGreater(

            result["total_customers"],

            0

        )

        self.assertEqual(

            result["total_customers"],

            result["retained_customers"]

            + result["churned_customers"]

        )

        self.assertGreaterEqual(

            result["churn_rate"],

            0

        )

        self.assertLessEqual(

            result["churn_rate"],

            100

        )


    def test_04_analytics_filters(self):

        result = analytics(

            contract="Month-to-month"

        )

        self.assertGreater(

            result["overview"]["total_customers"],

            0

        )

        for group in result["contract_analysis"]:

            self.assertEqual(

                group["name"],

                "Month-to-month"

            )


    def test_05_dataset_quality(self):

        quality = data_quality()

        self.assertEqual(

            quality["total_rows"],

            quality["cleaned_rows"]

            + quality["removed_rows"]

        )


    # =====================================
    # MODEL TESTS
    # =====================================

    def test_06_model_report(self):

        report = load_report()

        self.assertIn(

            report["best_model"],

            [model["name"] for model in report["models"]]

        )

        self.assertEqual(

            report["training_records"]

            + report["validation_records"]

            + report["testing_records"],

            report["total_customers"]

        )

        self.assertGreaterEqual(

            report["test_results"]["roc_auc"],

            0

        )

        self.assertLessEqual(

            report["test_results"]["roc_auc"],

            1

        )

        matrix = report["test_results"][
            "confusion_matrix"
        ]

        self.assertEqual(

            sum(matrix.values()),

            report["testing_records"]

        )


    def test_07_customer_prediction(self):

        report = load_report()

        customer = {

            field["name"]: field["default"]

            for field in report["schema"]

        }

        result = predict(

            PredictionRequest(
                customer=customer
            )

        )

        self.assertGreaterEqual(

            result["churn_probability"],

            0

        )

        self.assertLessEqual(

            result["churn_probability"],

            100

        )

        self.assertAlmostEqual(

            result["churn_probability"]

            + result["retention_probability"],

            100,

            places=2

        )


    def test_08_invalid_prediction(self):

        with self.assertRaises(HTTPException):

            predict(

                PredictionRequest(
                    customer={}
                )

            )


    # =====================================
    # SHAP TESTS
    # =====================================

    def test_09_shap_configuration(self):

        info = explanation_info()

        self.assertEqual(

            info["status"],

            "available"

        )


    def test_10_local_shap(self):

        report = load_report()

        customer = {

            field["name"]: field["default"]

            for field in report["schema"]

        }

        result = explain_customer(

            PredictionRequest(
                customer=customer
            )

        )

        self.assertEqual(

            len(result["contributions"]),

            report["feature_count"]

        )

        self.assertLessEqual(

            result["additivity_error"],

            0.01

        )

        self.assertAlmostEqual(

            result["baseline_probability"]

            + result["positive_contribution"]

            + result["negative_contribution"],

            result["explained_probability"],

            places=2

        )


    @unittest.skipUnless(

        RUN_GLOBAL_SHAP,

        "Enable with --global-shap"

    )
    def test_11_global_shap(self):

        result = global_explanation()

        report = load_report()

        self.assertEqual(

            len(result["features"]),

            report["feature_count"]

        )

        scores = [

            feature["importance"]

            for feature in result["features"]

        ]

        self.assertTrue(

            all(score >= 0 for score in scores)

        )

        self.assertEqual(

            scores,

            sorted(scores, reverse=True)

        )


    # =====================================
    # RISK INTELLIGENCE TESTS
    # =====================================

    def test_12_risk_distribution(self):

        result = risk_dashboard()

        summary = result["summary"]

        self.assertEqual(

            summary["total_customers"],

            summary["high_risk"]

            + summary["moderate_risk"]

            + summary["low_risk"]

        )


    def test_13_revenue_exposure(self):

        customers = calculate_customer_risk()[
            "customers"
        ]

        self.assertGreater(

            len(customers),

            0

        )

        for customer in customers:

            expected = (

                customer["monthly_charge"]

                * customer["churn_probability"]

                / 100

            )

            self.assertAlmostEqual(

                customer["weighted_exposure"],

                expected,

                delta=0.02

            )

            self.assertLessEqual(

                customer["weighted_exposure"],

                customer["monthly_charge"] + 0.01

            )


    def test_14_risk_filter(self):

        result = risk_dashboard(

            risk="High"

        )

        for customer in result["customers"]:

            self.assertEqual(

                customer["risk_level"],

                "High"

            )


    # =====================================
    # EXECUTIVE DASHBOARD TESTS
    # =====================================

    def test_15_executive_dashboard(self):

        result = executive_dashboard(

            contract="All",

            internet="All",

            min_tenure=0,

            max_tenure=72

        )

        risk = result["risk_summary"]

        self.assertGreater(

            result["historical_overview"][
                "total_customers"
            ],

            0

        )

        heatmap_total = sum(

            cell["customers"]

            for cell in result["heatmap"]["cells"]

        )

        self.assertEqual(

            heatmap_total,

            risk["total_customers"]

        )

        self.assertLessEqual(

            len(result["portfolio"]),

            600

        )


    def test_16_invalid_tenure_filter(self):

        with self.assertRaises(HTTPException):

            executive_dashboard(

                contract="All",

                internet="All",

                min_tenure=60,

                max_tenure=12

            )


    # =====================================
    # RETENTION STRATEGY TESTS
    # =====================================

    def test_17_campaign_selection(self):

        result = campaign(

            risk="All",

            contract="All",

            limit=20

        )

        self.assertGreater(

            result["selected_customers"],

            0

        )

        self.assertLessEqual(

            result["selected_customers"],

            20

        )

        self.assertEqual(

            result["selected_customers"],

            len(result["customers"])

        )

        scores = [

            customer["weighted_exposure"]

            for customer in result["customers"]

        ]

        self.assertEqual(

            scores,

            sorted(scores, reverse=True)

        )


    def test_18_recommendation_engine(self):

        result = campaign(

            risk="All",

            contract="All",

            limit=10

        )

        for customer in result["customers"]:

            self.assertTrue(

                customer["recommendations"]

            )

            for action in customer["recommendations"]:

                self.assertTrue(

                    action["title"]

                )

                self.assertTrue(

                    action["description"]

                )


    def test_19_individual_strategy(self):

        result = campaign(

            risk="All",

            contract="All",

            limit=1

        )

        customer_id = result["customers"][0][
            "customer_id"
        ]

        strategy = customer_strategy(

            customer_id=customer_id,

            use_shap=False

        )

        self.assertEqual(

            strategy["customer"]["customer_id"],

            customer_id

        )

        self.assertTrue(

            strategy["recommendations"]

        )


    def test_20_shap_retention_strategy(self):

        result = campaign(

            risk="All",

            contract="All",

            limit=1

        )

        customer_id = result["customers"][0][
            "customer_id"
        ]

        strategy = customer_strategy(

            customer_id=customer_id,

            use_shap=True

        )

        self.assertIsNotNone(

            strategy["explanation"]

        )

        self.assertTrue(

            strategy["recommendations"]

        )

        self.assertLessEqual(

            strategy["explanation"][
                "additivity_error"
            ],

            0.01

        )


    def test_21_unknown_customer(self):

        with self.assertRaises(HTTPException):

            customer_strategy(

                customer_id="INVALID-CUSTOMER-ID",

                use_shap=False

            )


if __name__ == "__main__":

    print("\n" + "=" * 55)

    print("RETAINIQ AI - SYSTEM TESTING")

    print("=" * 55 + "\n")

    unittest.main(
        verbosity=2
    )
