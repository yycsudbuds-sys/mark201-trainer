"""Write docs/ART_BRIEF.md: every picture Imperium needs, each with its file name, size, where it is used and a
prompt that can be pasted into an image generator as it stands (the locked style is written into every prompt).

  python tools/art/make_brief.py

Edit the tables here, not the Markdown. "live" means the game already loads that file name today; "reserved" means
the name is fixed and the screen that uses it arrives in the phase shown."""
import io, json, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

STYLE = ("Painterly Roman fresco in the manner of the Pompeian wall paintings, visible brushwork on plaster with fine craquelure, "
         "warm late afternoon Mediterranean light falling from the upper left, long soft shadows. Limited palette: Pompeian red, Tyrian purple, "
         "gold leaf, bronze, Carrara marble white, lapis blue, olive green, warm ochre. Matte, slightly desaturated, no photographic detail, "
         "no text, no lettering, no borders, no watermark, nothing modern.")
SCENE = "Wide establishing view, low horizon, a calm area with little detail across the middle of the frame where interface panels will sit, darker and quieter toward the edges. "
PORTRAIT = "Head and shoulders portrait, three quarter view facing right, plain dark umber fresco background, face lit from the upper left, calm and characterful, painted not photographed. "
TOKEN = "A single subject centred on a fully transparent background, seen from a three quarter front view, clear silhouette that reads at 48 pixels, soft contact shadow only. "
ITEM = "A single object centred on a fully transparent background, three quarter view, lit from the upper left, soft contact shadow only. "
INSIGNIA = "A round cast metal military decoration (phalera) seen straight on, centred on a fully transparent background, raised relief with a bevelled rim lit from the upper left. "
TILE = "Seamless tileable texture, flat even lighting, no objects, no vignette, edges wrap without a seam. "

def P(pre, subject): return (pre + subject.strip() + " " + STYLE).replace("  ", " ")

SCENES = [  # name, where, status, subject
 ("scene-atrium", "The Atrium (the hall after login), behind the banners", "live",
  "The atrium of a wealthy Roman house seen from the entrance: Pompeian red walls with painted panels, a row of white marble columns each side, a shallow impluvium pool in a black and white mosaic floor, an open compluvium letting a shaft of dusty light fall into the room, a doorway to a sunlit garden at the far end."),
 ("scene-camp", "Camp (course home), Drill, and behind every battle", "live",
  "A Roman marching camp at dusk on a low rise: rows of leather tents, a timber palisade with a gate tower, crimson vexilla on poles, cooking fires beginning to glow, distant blue hills and a banded sunset sky."),
 ("scene-triumph", "Result screens and the earned-moment ceremonies", "reserved (phase 3)",
  "A triumphal procession entering Rome: a marble triumphal arch hung with laurel garlands, a road strewn with petals, crowds as soft shapes on both sides, gilded standards catching the sun, temples on the hill behind."),
 ("scene-gate", "The Gate (login)", "reserved (phase 2, after sign-off)",
  "The great gate of a Roman city wall at sunrise seen from the road: twin arched gateways in travertine, bronze studded doors standing open, two sentries as small figures, cypress trees and a paved road leading in."),
 ("scene-wartable", "Campaign (the conquest map)", "reserved (phase 2, after sign-off)",
  "Inside a commander's tent: a heavy oak table with an unrolled map held down by bronze weights and a dagger, oil lamps, a scarlet cloak over a folding stool, the tent flap open to a camp at night."),
 ("scene-stormplain", "Simulation (the timed exam)", "reserved (phase 2, after sign-off)",
  "A wide empty plain under a gathering storm: two distant battle lines as thin dark bands, tall grass bent by wind, shafts of light breaking through heavy cloud, a single standard in the foreground."),
 ("scene-colosseum", "Arena modes and the Colosseum (duels)", "reserved (phase 6)",
  "The floor of a Roman amphitheatre seen from the gladiators' gate: raked sand, the curved tiers full of spectators as soft colour, awnings casting striped shade, the imperial box draped in purple."),
 ("scene-library", "Learn (lessons and cheat sheets)", "reserved (phase 2, after sign-off)",
  "A Roman library room: tall wall niches filled with papyrus scrolls and their tags, a marble reading table with an oil lamp and an open scroll, a bust on a plinth, light from a high window."),
 ("scene-curia", "Progress, and the Curia (rankings)", "reserved (phase 5)",
  "The interior of the Senate house: three broad marble steps of benches each side, a coloured marble floor, tall bronze doors standing open to daylight, a statue of Victory on a pedestal at the far end."),
 ("scene-market", "The Market (shop)", "reserved (phase 3)",
  "A covered Roman market street: stalls under striped awnings with amphorae, helmets, bolts of dyed cloth and bronze ware, a colonnade behind, a brick arch at the end of the street."),
 ("scene-armoury", "Settings", "reserved (phase 2, after sign-off)",
  "A legion's armoury: racks of pila and gladii, scuta stacked against a plastered wall, helmets on pegs, a workbench with tools, light from a small barred window."),
 ("scene-orbis", "The Empire (Orbis Romanus)", "reserved (phase 7)",
  "A marble map room: a huge floor mosaic of the Mediterranean world, bronze province markers standing on it, columns around the edge, banners of the legions hanging from the gallery above."),
]
PROVINCES = [  # the sky behind the battle line in each province
 ("italia", "Rolling Italian hills with umbrella pines and a distant walled town, golden evening sky."),
 ("hispania", "A dry Iberian plateau with red earth, holm oaks and a hill fort on a rocky spur, hot hazy sky."),
 ("gallia", "Deep green Gaulish forest edge with a timber and earth rampart town on a hill, misty light."),
 ("britannia", "Chalk downs under a grey and silver sky, a ring fort on the ridge, wind in long grass."),
 ("germania", "A dark fir forest and marsh under low cloud, palisaded village smoke rising, cold light."),
 ("graecia", "Greek coast with a white temple on a headland, olive groves, bright sea and clear sky."),
 ("asia", "Anatolian highland with a fortified citadel on a crag, poplars along a river, amber dusk."),
 ("aegyptus", "The Nile bank with palms, a pylon temple and a distant lighthouse, pale gold desert light."),
]
BANNERS = [
 ("banner-mark201", "MARK 201 banner in the Atrium", "live", "The Roman Forum on market day: stalls with striped awnings selling fruit, cloth and pottery in front of a colonnaded basilica, a few figures bargaining, a temple beyond."),
 ("banner-mark201f", "MARK 201 Final banner in the Atrium", "live", "The Capitoline temple at sunset at the top of a broad flight of marble steps, gilded roof ornaments catching the light, a stone pine and two cypresses beside it."),
 ("banner-fin201", "FIN 201 banner in the Atrium", "live", "The harbour of Ostia at dusk: a merchant ship with a red sail coming in past a lighthouse, warehouses with amphorae stacked on the quay, calm water reflecting the sky."),
]
TEXTURES = [
 ("tex-marble", "512 x 512", "Every light marble surface: answer tablets, day theme panels", "White Carrara marble with soft grey veining, honed not polished."),
 ("tex-marble-dark", "512 x 512", "Every dark marble surface: account plate, rail, result stele by night", "Nero Marquina black marble with fine warm white veins, honed."),
 ("tex-bronze", "384 x 384", "Every bronze button and plate", "Aged cast bronze with a soft brushed grain and faint darker patina in the low spots."),
 ("tex-parchment", "512 x 512", "Everything you read: questions, explanations, missed answers", "Pale vellum parchment with fine fibres and a few faint foxing marks."),
 ("tex-cloth", "256 x 256", "Banners and ribbons (the dye colour is laid over it in the game)", "Neutral mid grey coarse wool weave seen flat, visible warp and weft, no colour cast."),
]
MAPS = [
 ("map-parchment", "2048 x 1024", "Campaign map base", "reserved (phase 2, after sign-off)", "An antique hand painted map of the Mediterranean world on vellum, coastlines in sepia ink, mountain ranges as small painted ridges, seas in washed lapis blue, no labels."),
 ("map-orbis", "4096 x 2048", "The Empire map", "reserved (phase 7)", "A large painted map of the Roman world from Britannia to Aegyptus on plaster, provinces in muted fresco colours separated by thin gold lines, seas in lapis blue with small painted waves, no labels."),
]
CAST = [
 ("portrait-legatus", "The Legatus (mentor): result screens, briefings", "live", "A Roman legionary legate in his fifties: short grey hair, weathered tanned face, a muscled bronze cuirass with a knotted crimson sash, a scarlet cloak pinned at the shoulder."),
 ("portrait-quartermaster", "The Quartermaster (shop)", "reserved (phase 3)", "A stout cheerful Roman camp quartermaster in his forties: balding, short dark beard, a leather apron over a tunic, a wax tablet and stylus tucked under one arm."),
 ("portrait-lanista", "The Lanista (duel master)", "reserved (phase 6)", "A lean scarred lanista, trainer of gladiators, in her forties: cropped black hair, a broken nose, a leather shoulder guard over a dark tunic, a wooden training sword on her shoulder."),
 ("portrait-censor", "The Censor (ranks)", "reserved (phase 5)", "An austere elderly Roman censor: thin face, white hair, a toga with a broad purple border, a scroll of the census roll in his hand."),
]
ENEMIES = [
 ("portrait-catilina", "Italia", "Lucius Sergius Catilina, a rebel Roman senator: clean shaven, short dark hair, intense eyes, a dark toga over a breastplate."),
 ("portrait-viriathus", "Hispania", "Viriathus, a Lusitanian chieftain: wild dark hair, full beard, a round leather shield on his back, a bronze torc."),
 ("portrait-vercingetorix", "Gallia", "Vercingetorix, king of the Arverni: long brown hair, a long moustache, a gold torc, a checked wool cloak over mail."),
 ("portrait-boudica", "Britannia", "Boudica, queen of the Iceni: long red hair, a fierce steady gaze, a heavy gold torc, a multicoloured tunic and a cloak fastened with a brooch."),
 ("portrait-arminius", "Germania", "Arminius, warlord of the Cherusci: long brown hair tied in a side knot, full beard, a Roman officer's cuirass worn with a fur cloak."),
 ("portrait-kleomenes", "Graecia", "Kleomenes, a Spartan strategos: short dark hair, full beard, a bronze Corinthian helmet pushed back on his head, a crimson cloak."),
 ("portrait-mithridates", "Asia", "Mithridates, king of Pontus: short dark hair, full beard, a white royal diadem, a richly patterned eastern robe over scale armour."),
 ("portrait-achillas", "Aegyptus", "Achillas, a Ptolemaic general: clean shaven, short black hair, a Hellenistic bronze helmet with a tall crest, a linen cuirass with a blue cloak."),
]
ITEMS = [
 ("item-crest-red", "Crimson helmet crest", "A Roman helmet's horsehair crest dyed crimson, on its bronze holder."),
 ("item-crest-white", "White horsehair crest", "A Roman helmet's horsehair crest in natural white, on its bronze holder."),
 ("item-crest-black", "Black horsehair crest", "A Roman helmet's horsehair crest dyed black, on its bronze holder."),
 ("item-crest-gold", "Gilded crest", "A Roman officer's transverse helmet crest of gilded feathers, on a gilt holder."),
 ("item-emblem-wings", "Wings and bolts shield", "A red Roman scutum painted with golden eagle wings and thunderbolts around a bronze boss."),
 ("item-emblem-bolt", "Jupiter's bolt shield", "A red Roman scutum painted with a single large golden thunderbolt across a bronze boss."),
 ("item-emblem-boar", "The boar shield", "A red Roman scutum painted with a charging golden boar above a bronze boss."),
 ("item-emblem-eagle", "The eagle shield", "A red Roman scutum painted with a golden eagle with spread wings above a bronze boss."),
 ("item-cloak-red", "Soldier's red cloak", "A folded Roman military cloak of madder red wool with a bronze brooch."),
 ("item-cloak-green", "Forest green cloak", "A folded Roman military cloak of forest green wool with a bronze brooch."),
 ("item-cloak-white", "Bleached wool cloak", "A folded Roman military cloak of bleached white wool with a bronze brooch."),
 ("item-cloak-purple", "Tyrian purple cloak", "A folded Roman general's cloak of deep Tyrian purple wool with a gold brooch and a gold embroidered edge."),
 ("item-banner-spqr", "SPQR banner", "A crimson vexillum on a crossbar with gold fringe and a plain gold wreath device, on a spear shaft."),
 ("item-banner-legio", "Legion numeral banner", "A crimson vexillum on a crossbar with gold fringe and a gold bull device, on a spear shaft with silver discs."),
 ("item-banner-aquila", "The eagle standard", "A legionary aquila: a gilded eagle with raised wings gripping a thunderbolt, on a tall pole with a small crimson pennant."),
 ("item-table-oak", "Oak war table", "A sturdy Roman campaign table of pale oak with bronze corner fittings, seen from above at an angle."),
 ("item-table-walnut", "Dark walnut war table", "A Roman campaign table of dark polished walnut with bronze lion paw feet, seen from above at an angle."),
 ("item-table-marble", "Carrara marble war table", "A Roman table with a white Carrara marble top on carved bronze legs, seen from above at an angle."),
]
UNITS = [
 ("unit-legionary", "Your line in every battle", "A Roman legionary standing ready: segmented armour, red tunic, rectangular red scutum with gold wings, pilum upright, bronze helmet."),
 ("unit-centurion", "Pursuits and streak moments", "A Roman centurion: mail shirt with decorations, transverse red crest, vine staff in hand, greaves."),
 ("unit-signifer", "The standard in the battle line", "A Roman signifer in a wolf pelt carrying a signum with silver discs and a crimson tassel."),
 ("unit-aquilifer", "Victory moments", "A Roman aquilifer in a lion pelt holding the gilded eagle standard high."),
 ("unit-ballista", "Siege (chapter boss)", "A Roman ballista bolt thrower on its timber frame with a two man crew loading it."),
 ("unit-siegetower", "Siege (chapter boss)", "A Roman timber siege tower on wheels covered with wet hides, a ramp raised at the top."),
 ("unit-rebel", "Enemy line, Italia", "A rebel Roman soldier in mismatched old armour with a dark oval shield and a spear."),
 ("unit-iberian", "Enemy line, Hispania", "An Iberian warrior with a small round caetra shield, a curved falcata sword and a white tunic with a red border."),
 ("unit-gaul", "Enemy line, Gallia", "A Gaulish warrior with a tall oval shield in blue and yellow, checked trousers, a long sword and limed spiked hair."),
 ("unit-briton", "Enemy line, Britannia", "A Briton warrior with blue woad patterns on bare arms, a long oval shield and a spear."),
 ("unit-german", "Enemy line, Germania", "A Germanic warrior in a fur cloak with a hexagonal dark shield, a framea spear and a suebian knot."),
 ("unit-hoplite", "Enemy line, Graecia", "A Greek hoplite with a round bronze aspis shield, a Corinthian helmet with a crest, a linen cuirass and a long spear."),
 ("unit-pontic", "Enemy line, Asia", "A Pontic soldier in scale armour with a crescent shield, a Phrygian helmet and a curved sword."),
 ("unit-egyptian", "Enemy line, Aegyptus", "A Ptolemaic soldier with a white oval thureos shield, a bronze helmet, a linen cuirass and a spear."),
]
RANKS = ["Probatus", "Tiro", "Munifex", "Miles", "Immunis", "Decanus", "Tesserarius", "Optio", "Signifer", "Aquilifer", "Cornicularius", "Centurio", "Pilus Prior", "Primus Pilus",
         "Praefectus Castrorum", "Tribunus Angusticlavius", "Tribunus Laticlavius", "Legatus Legionis", "Quaestor", "Aedilis", "Praetor", "Propraetor", "Consul", "Proconsul", "Censor",
         "Princeps Senatus", "Dictator", "Triumphator", "Imperator", "Augustus"]
DEVICES = ["a plain wooden training sword", "a single upright pilum", "a pickaxe crossed with a spade", "a gladius, point up", "a carpenter's square and a hammer",
           "a tent with a small pennant", "a square watchword tablet (tessera)", "a staff with a round knob (hastile)", "a signum standard with three discs", "an eagle standard with spread wings",
           "a small horn shaped ornament from a helmet", "a vine staff crossed with a gladius", "a transverse crested helmet", "a transverse crested helmet above a laurel sprig", "a fortified camp gate",
           "a narrow striped tunic with a sword belt", "a broad striped tunic with a sword belt", "a muscled cuirass with a knotted sash", "a money chest with a key", "a temple front",
           "a curule chair", "a curule chair above crossed fasces", "a pair of fasces flanking a wreath", "a pair of fasces with axes flanking a wreath", "a census scroll and a stylus",
           "a senator's ring above an open scroll", "a single fasces with its axe inside a wreath", "a four horse triumphal chariot", "a laurel wreath around an eagle", "a radiate crown above a laurel wreath"]
TIERS = [("iron with a dark patina", "no border ornament"), ("bronze", "a rope border"), ("silver", "a bead and reel border"), ("gold", "a laurel border"),
         ("gold with a Tyrian purple enamel field", "a laurel border"), ("gold with a Tyrian purple enamel field and small inset garnets", "an oak leaf and laurel border")]

def section(out, title, intro, head, rows):
    out.append(f"\n## {title}\n\n{intro}\n\n| " + " | ".join(head) + " |\n|" + "---|" * len(head))
    for r in rows: out.append("| " + " | ".join(str(c).replace("|", "/") for c in r) + " |")

def main():
    out = ["# Imperium art brief", "",
           "Every picture the game needs: its file name, size, where it is used, and a prompt you can paste into an image generator as it stands.",
           "This file is written by `tools/art/make_brief.py`; edit the tables there and run it again.", "",
           "## How art gets into the game", "",
           "1. Make the picture at the size given (or larger at the same shape) and save it under the file name given, as `.webp` (preferred), `.avif`, `.png` or `.jpg`.",
           "2. Put it in `app/art/`. If a placeholder of that name is there, replace it.",
           "3. Run `python tools/build.py` (it rewrites `app/art/manifest.js`), then the usual release steps.", "",
           "No code changes. The game asks for a picture by name through `app/art.js`; a name with no file falls back to what the game can draw itself, so a missing picture never breaks a screen.",
           "The five material textures are the one exception to the format rule: the stylesheets ask for `tex-*.webp` by that exact name, so keep them WebP.", "",
           "**Status.** *live* means the game loads that name today (in the new look). *reserved* means the name is fixed and the screen that shows it arrives in the phase named. "
           "Everything in `app/art/` at the moment is a placeholder painted by `tools/art/make_placeholders.py` and listed in `app/art/placeholders.json`; that script never overwrites a file you supply.", "",
           "## The locked style", "", "> " + STYLE, "",
           "One light for everything: late afternoon sun from the upper left, the same direction the interface's bevels and shadows use. Keep the palette to the eight pigments above. "
           "Scenes are painted loose and quiet in the middle, because panels sit there. Nothing carries lettering: the game sets all text itself.", "",
           "Budgets: scenes under 350 KB, banners under 150 KB, portraits and tokens under 60 KB, textures under 80 KB (WebP quality 80 is usually right)."]
    section(out, "Scene backgrounds", "1920 x 1080, opaque. Shown full screen behind the interface, slightly blurred and dimmed by night.", ["File", "Used", "Status", "Prompt"],
            [(f"`{n}`", w, s, P(SCENE, sub)) for n, w, s, sub in SCENES])
    section(out, "Province skies", "1920 x 1080, opaque. The land behind the battle line when you fight in that province. Reserved for phase 2, after sign-off; until a file exists the camp scene is used.", ["File", "Province", "Prompt"],
            [(f"`scene-{k}`", k.capitalize(), P(SCENE, sub + " The lower third is open ground where two battle lines will be drawn.")) for k, sub in PROVINCES])
    section(out, "Course banners", "960 x 640, opaque. Sewn into the arched panel at the top of each course's banner; the top corners are cropped by the arch, so keep the subject low and central. "
            "A new course needs one file named `banner-<course id>`.", ["File", "Used", "Status", "Prompt"], [(f"`{n}`", w, s, P("", sub + " Composition centred, sky filling the upper third.")) for n, w, s, sub in BANNERS])
    section(out, "Material textures", "Square, opaque, seamless. All live.", ["File", "Size", "Used", "Prompt"], [(f"`{n}`", sz, w, (TILE + sub + " No text, no watermark.")) for n, sz, w, sub in TEXTURES])
    section(out, "Map textures", "Opaque. The game draws borders, labels and markers over them.", ["File", "Size", "Used", "Status", "Prompt"], [(f"`{n}`", sz, w, s, P("", sub)) for n, sz, w, s, sub in MAPS])
    section(out, "The cast", "512 x 512, opaque, shown in a round bronze medallion (the corners are cropped). Four named characters speak short lines.", ["File", "Who and where", "Status", "Prompt"],
            [(f"`{n}`", w, s, P(PORTRAIT, sub)) for n, w, s, sub in CAST])
    section(out, "Enemy commanders", "512 x 512, opaque, same framing as the cast. They replace the drawn portraits in sieges and briefings (reserved for phase 2, after sign-off). The existing names, taunts and lines stay.", ["File", "Province", "Prompt"],
            [(f"`{n}`", w, P(PORTRAIT, sub + " A proud adversary, not a villain.")) for n, w, sub in ENEMIES])
    section(out, "Shop items", "384 x 384, transparent background. One per cosmetic the Quartermaster sells (reserved for phase 3).", ["File", "Item", "Prompt"], [(f"`{n}`", w, P(ITEM, sub)) for n, w, sub in ITEMS])
    rows = []
    for i, name in enumerate(RANKS):
        metal, border = TIERS[i // 5]
        rows.append((f"`rank-{i + 1:02d}`", f"{i + 1}. {name}", P(INSIGNIA, f"Insignia of the rank {name}: the disc is {metal} with {border}, and the raised device at its centre is {DEVICES[i]}.")))
    section(out, "Rank insignia", "256 x 256, transparent background. One per rank of the approved ladder (reserved for phase 3). Five ranks to a tier; the metal changes with the tier.", ["File", "Rank", "Prompt"], rows)
    section(out, "Unit tokens", "256 x 256, transparent background. The figures in the battle line (reserved for phase 2, after sign-off; until then the drawn soldiers stay).", ["File", "Used", "Prompt"], [(f"`{n}`", w, P(TOKEN, sub)) for n, w, sub in UNITS])
    n = len(SCENES) + len(PROVINCES) + len(BANNERS) + len(TEXTURES) + len(MAPS) + len(CAST) + len(ENEMIES) + len(ITEMS) + len(RANKS) + len(UNITS)
    out += ["", "## Count", "", f"{n} pictures: {len(SCENES) + len(PROVINCES)} scenes, {len(BANNERS)} banners, {len(TEXTURES)} textures, {len(MAPS)} maps, {len(CAST) + len(ENEMIES)} portraits, {len(ITEMS)} items, {len(RANKS)} insignia, {len(UNITS)} tokens.", ""]
    path = os.path.join(ROOT, "docs", "ART_BRIEF.md")
    io.open(path, "w", encoding="utf-8", newline="\n").write("\n".join(out))
    print(f"{n} pictures -> docs/ART_BRIEF.md")

if __name__ == "__main__": main()
