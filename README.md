# Sonepur

Run `npm ci` then `npm run dev`. The two GeoJSON files and prepared layout are included. Python is only needed to refresh or audit the layout.

Built by Srishant Kumar

Use **G** or **Garage** to choose a character and vehicle, then select **Apply & play**. The chosen vehicle replaces your current ride, including when you are parked. Press **N** to switch between day and night. The browser remembers these settings. Use `?night=1&mandir=10` for the night view from the courtyard.

The three supplied Grab3D character files include their walk and run clips. Seated poses are fitted in code. The Arif X Ten GLB and Vespa, Enzo and Stradale FBX models use local resources in `public/models`. The Enzo archive omits 0FF9DA74.png, so the model reuses its main paint map. Confirm vehicle redistribution permissions before publishing.

Ride from Hariharnath Road outside the main gate. W accelerates, S brakes and reverses, A/D steer and Space brakes. Click Get off bike or press E to brake and dismount, walk using WASD, hold Shift to run and press E near the bike to remount. Drag to look around. R resets to the last destination.

Click the circular minimap or press M to pause and select one of seven destinations. Click elsewhere on the full map to travel to a nearby road. Esc resumes play. Travel keeps you on foot if you are walking. Mandir and courtyard visits start on foot with the vehicle parked outside. The red dot on the minimap marks your vehicle.

[OSM node 12595769736](https://www.openstreetmap.org/node/12595769736) lies in Overture footprint a73a5821-ed97-4519-a140-1a3e76197999, which is replaced by the custom model. The orientation follows that footprint toward Hariharnath Road. Gate placement, courtyard dimensions, materials and ornamentation are estimated from the reference photos. The clearance audit covers the input layout before this replacement.

## Data and checks

- `npm test` checks road geometry, heights and triangulation.
- `npm run build` creates the static site in dist.
- With overturemaps installed in a Python environment, run `python scripts/prepare.py` after refreshing the source files, then `python scripts/verify.py`. Both use Shapely, installed by overturemaps. The audit checks source hashes, bounds, clearance and overlap. Update camera targets if named features change.
- The original GeoJSON stays untouched. layout.json contains footprint corrections in local metres keyed by Overture ID, plus generated scenery. An empty override suppresses a footprint. The app uses only Overture for sourced buildings. Estimated heights, decorative trees, placeholder houses, windows, roof enclosures and tanks are illustrative. Buildings are batched by 250 m tile with frustum culling. Source data is loaded up front. Full streaming remains future work.
- Unspecified road widths use 10 m for primary, 5 m for living streets, 3.5 m for construction and 2 m for steps and paths. Line-only rivers use a schematic 14 m width and ditches 2 m. These are rendering choices.
- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [Overture Maps Foundation](https://overturemaps.org/), Google Open Buildings and Microsoft ML Buildings. Data and derived layout under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

## Sonepur Junction

Use M and choose destination 4. Park in front of the entrance and press E. Walk past the ring fountain, over the striped crossing and through the ticket hall. At Platform 1 turn right along the platform, past the bench, to reach the blue-railed footbridge. Stairs connect to the central and far platforms. E remounts the bike when you return to it.

The station uses [OSM node 7629065061](https://www.openstreetmap.org/node/7629065061) and the supplied rail and platform geometry. The exterior and garden interpret the supplied architectural video, particularly 00:05, 00:10, 00:30 and 00:45. The café seating and ceiling draw on 00:48. The model is an interpretation, not a survey of present-day construction. The walkable concourse, footbridge, in-game platform numbers and two static train sets are illustrative. The custom scene replaces generic structures and trees within the station area.

## Mandir frame study

Near Hariharnath, press V to cycle through two rear aerial views, a street-side overview, a closer view of the striped mandir, the main entrance, the market, the gold portico, the altar, the left exit and the illuminated roof. Esc returns to the player. The same views can be opened with ?mandir=1 through ?mandir=10. The local reference gallery at previews/mandir-reference/index.html indexes the 221 supplied frames. It is excluded from the production site.

The gate is the white tiered structure with corner chhatris. The separate main shrine has a striped conical roof. The arcades, rear hall, roof ornaments and smaller orange roof across the road are photo-based estimates. They are not surveyed geometry. The model retains the original mapped temple anchor and street alignment.

The market stock, hanging cloth and smaller architectural details are visual approximations. The local materials use [Poly Haven scans and HDR lighting](https://polyhaven.com/license) with custom pigmentation and wear. Source assets in `public/materials` include [white plaster 02](https://polyhaven.com/a/white_plaster_02), [red plaster weathered](https://polyhaven.com/a/red_plaster_weathered), [grey plaster 03](https://polyhaven.com/a/grey_plaster_03), [terracotta floor tiles](https://polyhaven.com/a/terracotta_floor_tiles), [worn corrugated iron](https://polyhaven.com/a/worn_corrugated_iron), [aerial asphalt 01](https://polyhaven.com/a/aerial_asphalt_01), [venice sunset](https://polyhaven.com/a/venice_sunset).

Walk around Nandi and through the middle doorway to see the altar at eye level. Turn left to exit into the courtyard. The door position and interior dimensions are estimates. The altar relief uses the supplied photo in public/materials/sanctum.png. Confirm permission to distribute the photo before publishing.

## Naulakha Mandir

Choose marker 7 on the map. The vehicle stays on the road, and you arrive on foot facing the gateway. Walk through the tower, pass the fenced statue on either side and climb the steps to the prayer hall. The camera switches to eye level inside. The shrine grilles stay closed as shown in the walkthrough.

Press C or select Wide view for a wider third-person camera. Drag to orbit and tilt, scroll to adjust distance, and press C again to reset. Open `/?naulakha=0&wide=1&night=0` to start across the street facing the complete tower. Walls shorten the camera distance.

Use V near this temple to cycle through eight views. Esc resumes play. N switches lighting. Open `/?naulakha=0` to start at the entrance, `/?naulakha=1&night=0` for the daylight gateway or `/?naulakha=3&night=1` for the illuminated compound.

The entrance reference is the supplied pin at 25.688486 N, 85.189315 E. The setback and alignment are estimated from the local street, building footprints and videos. The gateway palette follows IMG_6239 and IMG_6240. The hall combines the supplied panorama with the orange and yellow finishes seen in the walkthrough. The evening decorations are an interpretation. The side stair is decorative.

The local frame viewer at `previews/naulakha-reference/index.html` includes all 466 aerial frames and 704 walkthrough frames. It supports scrubbing and arrow keys. The gallery stays outside the production build. Six walkthrough frames and two supplied photographs are used as textures in `public/materials/naulakha` for the painted figures, murals, grille and shrine details. Confirm redistribution rights before publication.

## Map and navigation

Press M or click the radar. Scroll over a location to zoom, drag to pan, or use the plus and minus controls. The zoom readout resets the city view. My location centres the player.

Click the map or a numbered marker to set a waypoint. Resume with M or Esc and follow the purple road line. The edge dot marks where the route leaves the radar. Dashed sections indicate direct bearings between the pin or player and the road and can cross obstacles. The route updates as you move or change vehicles. Clear pin cancels navigation. The left list still offers instant travel, and Travel to road jumps to the road nearest your pin.

Routes follow the game's bidirectional roads. They do not enforce real traffic rules or check every obstruction. A disconnected road shows a bearing only.

## Old Gandak crossing and elevation

Use map entry 5 for midspan or open `/?gandak=55&night=0` to approach the red gateway from the west. Press V near the bridge for four aerial angles, then Esc to ride again. `/?gandak=55&drone=1&night=0` opens directly above the river. The local viewer in `previews/gandak-reference/index.html` contains 932 orientation-corrected frames at 24 fps. Reference moments include frame 4 for the road girders, 366 and 660 for the railway profiles and 750 for the stepped bank.

The map supplies road way 44692422 and two distinct railway ways 44692399 and 816839299. Each alignment retains its own geometry. The piers, reddish portals, riverbank details, boat and deck profiles are visual estimates. The river level is 0.04 game metres. The default central deck sits 10 metres above it, with 120 m ramps at both ends and a 30 m pier spacing. These values do not describe surveyed heights.

### Editing heights

Press H during play. The panel shows your coordinates, surface height and the current ground or bridge setting.

- Use minus and plus on land to adjust a nearby point by 0.5 m or create one at your location. Points blend over the configured radius. The landmark sites stay level across their interiors.
- On the bridge, minus and plus adjust its overall deck height. Shift with minus or plus adjusts a local section. The endpoints taper into the approach roads.
- Use [ and ] to shorten or lengthen the ramps in 10 m increments. U undoes one edit.
- Press P to download the complete JSON. Replace `public/elevation.json` with that file and reload to keep the edits. Unsaved changes last only until reload.

The ground grid samples at about six metres. The initial elevation file covers the old bridge approaches, tagged embankments, bank and water bed. Other areas stay level until control points are provided. Keep changes gradual and check road access after editing.

## Moving Gandak trains

From map entry 5, hold **Q** on the road bridge to look towards the railway while riding. Release to return to the chase camera. **V** cycles through the drone views. For a direct start, open `/?gandak=365&night=0`.

The red coaches travel east towards Hajipur and the blue coaches travel west towards Sonepur. Each locomotive pulls nine coaches along its own mapped track, including the sloped ends. Trains run on a repeated game schedule near the crossing and pause with the game. These services are independent of the trains parked at Sonepur Junction.

## Pahadichak Girls High School

Choose **11 · Girls High School** on the map or open `/?school=0` to start on the lane near Sinha Ladies Tailor. Walk through the gate into the courtyard. Press **V** to cycle through four views and **Esc** to return to walking. The courtyard sits at 25.695833 N, 85.162778 E. Building dimensions are estimated from the reference photos.

## Sinha Ladies Tailor

Select **10 · Sinha Ladies Tailor** on the map or open `/?tailor=0`. Walk straight through the lavender doors to visit the workshop. The adjoining residence is exterior scenery. Press **V** nearby to cycle through the street, facade and workshop views, or **Esc** to resume walking. The model uses the business pin and estimated dimensions from the supplied Google Maps reference.

## Gaj Grah

Select **9 · Gaj Grah** on the map or open `/?gaj=0`. The statue faces north at 25.69175° N, 85.18720° E on the Sonepur approach to Old Gandak Bridge. The southern exit behind the statue leads toward Naulakha Mandir. The sculpture and railing dimensions are estimated from the reference photos.

Press **V** near the roundabout to cycle through the front, detail and aerial views. Press **Esc** to resume play. Open `/?gaj=1&night=0` for the daylight view.

## Sonepur Mela

[@sudeepsagar1807](https://github.com/sudeepsagar1807) contributed the fairground coordinates, the 2023 visitor map and the reference video used to design the market lanes and rides.

Press **M** and choose **8 · Sonepur Mela** to travel to the entrance. Select the numbered map pin for directions. Follow the market lane through the arch or take the loop past the rides. **N** switches lighting, **V** cycles three views and **Esc** returns to play.

Open `/?mela=0` for the gate or `/?mela=1&night=1` for the illuminated aerial view. The east approach is pinned at 25.69318° N, 85.18318° E. Open **M → Mela guide** to compare the game roads with the 2023 sketch, route to each sector or travel directly. The sector locations are approximate. The attractions are animated scenery and cannot be boarded.

## Village houses

Quick travel stop 12 opens the lane on foot with the vehicle parked nearby. Use `/?house=1&night=0` for the two adjoining houses, V for the balconies, lane and opposite boundary, and Esc to walk. The supplied location at 25.6953005 N, 85.1646899 E is treated as a panorama viewpoint. The cream and blue-striped homes face way 694292889. They have separate footprints, entrances and rooflines. Their heights, setbacks and unseen surfaces are estimates. The source panorama is excluded from game assets.
