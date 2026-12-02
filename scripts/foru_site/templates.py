"""Two build-time partials, without a client framework or runtime fetching."""
from pathlib import Path


def read_page(source, page):
    source = Path(source)
    text = (source / page).read_text()
    prefix = '../' * (len(page.split('/')) - 1)
    for name in ('navigation', 'footer'):
        marker = '<!-- include: ' + name + ' -->'
        if marker in text:
            partial = (source / '_includes' / (name + '.html')).read_text()
            text = text.replace(marker, partial.replace('{{root}}', prefix))
    return text
