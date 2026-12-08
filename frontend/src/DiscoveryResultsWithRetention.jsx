import DiscoveryResults from './DiscoveryResults.jsx'
import DiscoveryRetention from './DiscoveryRetention.jsx'

export default function DiscoveryResultsWithRetention(props) {
  return <div className="space-y-10">
    <DiscoveryResults {...props} />
    <DiscoveryRetention {...props} />
  </div>
}
