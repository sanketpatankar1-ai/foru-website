"""Build-time navigation enhancements; no browser JavaScript or content fabrication."""
import posixpath


def enhance_content(doc, page, settings):
    if page == 'index.html':
        return
    main = doc.main
    if main is None:
        return
    # Match the two-level BreadcrumbList emitted in the document head.
    nav = doc.new_tag('nav', attrs={'aria-label': 'Breadcrumb', 'class': 'foru-breadcrumbs'})
    items = doc.new_tag('ol')
    home = doc.new_tag('li')
    link = doc.new_tag('a', href=posixpath.relpath('index.html', posixpath.dirname(page)))
    link.string = 'FORU'
    home.append(link)
    current = doc.new_tag('li', attrs={'aria-current': 'page'})
    current.string = doc.h1.get_text(' ', strip=True)
    items.extend([home, current])
    nav.append(items)
    main.insert(0, nav)
    if page.startswith('services/'):
        candidates = [
            'services/website-development/index.html',
            'services/custom-software-development/index.html',
            'services/cloud-solutions/index.html',
        ]
        related = [target for target in candidates if target != page][:2]
        section = doc.new_tag('nav', attrs={'aria-label': 'Related services', 'class': 'foru-related-services'})
        heading = doc.new_tag('h2')
        heading.string = 'Related services'
        section.append(heading)
        links = doc.new_tag('ul')
        for target in related:
            item = doc.new_tag('li')
            anchor = doc.new_tag('a', href=posixpath.relpath(target, posixpath.dirname(page)))
            anchor.string = settings['pages'][target]['title'].split(' | ')[0]
            item.append(anchor)
            links.append(item)
        section.append(links)
        main.append(section)
