"""Run from RetainIQ-AI root after copying Phase 4 files."""
from pathlib import Path
import sys

path = Path('frontend/src/DataDiscovery.jsx')
old = "import DiscoveryResults from './DiscoveryResults.jsx'"
new = "import DiscoveryResults from './DiscoveryResultsWithRetention.jsx'"
if not path.is_file():
    sys.exit('Run this script from the RetainIQ-AI project root.')
for name in ('DiscoveryResultsWithRetention.jsx', 'DiscoveryRetention.jsx'):
    if not (path.parent / name).is_file():
        sys.exit(f'Copy frontend/src/{name} first.')
source = path.read_text(encoding='utf-8-sig')
if new in source and old not in source:
    print('Phase 4 integration is already complete.')
elif source.count(old) != 1 or new in source:
    sys.exit('Expected import not found exactly once. No changes made. Send your DataDiscovery.jsx.')
else:
    backup = path.with_suffix('.jsx.phase3-backup')
    if not backup.exists():
        backup.write_bytes(path.read_bytes())
    path.write_text(source.replace(old, new, 1), encoding='utf-8')
    print('DataDiscovery.jsx updated successfully. Phase 3 backup:', backup)
    print('Keep the backup outside your repository or delete it after verifying the upgrade.')
