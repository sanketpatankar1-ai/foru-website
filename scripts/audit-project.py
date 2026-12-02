"""Read-only source audit. Reports candidates; never deletes files or assumes dynamic assets."""
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import re
from foru_site.assets import references

root = Path(__file__).resolve().parents[1]
publication = json.loads((root / 'publication.json').read_text())
settings = json.loads((root / 'site.config.json').read_text())
source = root / publication['source']
used = set(references(source, publication['pages'], settings['dynamic_assets']))
# Metadata/manifest-generated assets are intentionally retained by the build.
used.update(source / p for p in ['assets/foru/images/foru-mark-2026-180.png', 'assets/foru/images/foru-mark-2026-192.png', 'assets/foru/images/foru-mark-2026-512.png', 'assets/foru/fonts/OFL.txt'])
used.update(source / '_includes' / (name + '.html') for name in ('navigation', 'footer'))
resolved_used = {p.resolve() for p in used}
groups = defaultdict(list)
files, secret_candidates = [], []
for path in sorted(source.rglob('*')):
    if not path.is_file():
        continue
    relative = str(path.relative_to(source))
    groups[hashlib.sha256(path.read_bytes()).hexdigest()].append(relative)
    files.append({'path': relative, 'bytes': path.stat().st_size, 'referenced_or_declared': path.resolve() in resolved_used or relative in publication['pages']})
    if path.suffix in ('.html', '.js', '.css', '.json', '.svg') and re.search(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{36}', path.read_text()):
        secret_candidates.append(relative)
report = {'files': files, 'duplicate_source_groups': [v for v in groups.values() if len(v) > 1], 'unreferenced_candidates': [f['path'] for f in files if not f['referenced_or_declared']], 'secret_pattern_candidate_paths': secret_candidates, 'limitations': 'Manual review is still required for new computed runtime URLs, dependency advisories and binary metadata. Reports are not deletion authorization.'}
output = root / 'reports/source-audit.json'
output.parent.mkdir(parents=True, exist_ok=True)
output.write_text(json.dumps(report, indent=2))
print(f"Audit: {len(files)} source files; {len(report['unreferenced_candidates'])} unreferenced candidates; {len(report['duplicate_source_groups'])} duplicate groups; {len(secret_candidates)} high-confidence secret-pattern matches. Report: {output}")
