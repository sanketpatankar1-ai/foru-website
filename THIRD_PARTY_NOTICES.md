# Third-party assets and software

- **GSAP and ScrollTrigger 3.15.0**: locally vendored JavaScript in `src/assets/foru/vendor/`. Original GreenSock copyright/license headers remain intact. Terms: https://gsap.com/standard-license/ . No Cashfree analytics or payment runtime is used.
- **DM Sans**: Google Fonts distribution, SIL Open Font License 1.1. The full required license is retained at `src/assets/foru/fonts/OFL.txt` and copied into every build. Original font CSS: https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap . Source project: https://github.com/google/fonts/tree/main/ofl/dmsans . Local WOFF2 files preserve the existing family and four requested weights.
- **Industry photography**: Pexels contributors, under https://www.pexels.com/license/ . See `docs/assets/PHOTO-CREDITS.md` and `photo-attribution.json` for individual source pages, contributor names and provenance. Only optimized runtime photographs and attribution metadata are retained. Depicted people and businesses are illustrative contexts, not FORU client endorsements.
- **Build tools**: Beautiful Soup (MIT), https://www.crummy.com/software/BeautifulSoup/ ; Soup Sieve (MIT), https://github.com/facelessuser/soupsieve . These are development dependencies and are not shipped as server software in the static site.
- **Character artwork**: original generated FORU rendered image assets. Existing provenance is documented in `docs/assets/CHARACTER-ARTWORK.md`; artwork is image-based motion graphics, not rigged character models.

Cashfree is a visual reference only. FORU is the website owner; no affiliation is represented. Historical reference screenshots and documentation are not included in the deployable package.
