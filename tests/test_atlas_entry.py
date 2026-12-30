"""Keep Daily life, World Atlas and the AI Guide as the biggest things on the opening screen, before the full list and the Town Square."""
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import build_hosted_assets


class AtlasEntryTest(unittest.TestCase):
    def test_daily_life_and_its_three_other_groups_are_the_stars_of_the_first_screen(self):
        home = build_hosted_assets.render_vercel("index.html")
        opening = home.split('class="start"')[1].split('class="things"')[0]
        self.assertIn('class="star-thing is-core" href="./life.html"', opening)
        for address, name in (("./sessions.html#subjects", "Learn"), ("./atlas.html#map", "World"), ("./media.html#make", "Create")):
            with self.subTest(name):
                self.assertIn(f'class="star-thing" href="{address}"', opening)
                self.assertLess(opening.index("<strong>Daily life</strong>"), opening.index(f"<strong>{name}</strong>"))
        # The doors also tell what is behind them.
        for name in ("World Atlas", "AI Guide", "Languages", "Art Quest"):
            self.assertIn(f"<span>{name}</span>", opening)
        self.assertIn('data-tab="layers"', build_hosted_assets.render_vercel("atlas.html"))
        self.assertNotIn("data-star-thing=", home)

    def test_the_atlas_page_has_the_same_bar_menu_and_look_as_every_page(self):
        page = build_hosted_assets.render_vercel("atlas.html")
        for part in ('data-experience="atlas"', 'id="workspace-sidebar"', 'id="workspace-header"', "site.css", "site.js"):
            self.assertIn(part, page)


if __name__ == "__main__":
    unittest.main()
