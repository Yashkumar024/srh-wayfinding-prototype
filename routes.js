/*
 * PLACEHOLDER ROUTE CONTENT — ILLUSTRATIVE ONLY
 * ------------------------------------------------
 * No verified SRH Campus Berlin floor plan or directions were available when
 * this prototype was made. Every step, distance, time and map path below is
 * invented for layout purposes and must NOT be used as real directions.
 *
 * To update with verified information, edit only this file:
 *   - steps[].dir   one of: straight | right | left | door | up | arrive
 *   - steps[].text  the instruction shown in large type on the phone
 *   - time / dist   estimates shown on the route overview
 *   - map.outside   true when the destination is a separate building
 *   - map.label     name drawn under that separate building
 *   - map.path      schematic map points in a 300 × 200 grid
 *                   (entrance is at 150,192; corridors at x=150, y=55, y=110)
 *   - steps[].photo optional photo of that step, e.g. "photos/event-lift-3.jpg"
 *                   (see photos/README.md). Steps without a photo show the
 *                   large direction arrow instead.
 *   - steps[].photoAlt optional short description of the photo
 *   - stepFree      only for routes whose main version uses stairs. The phone
 *                   asks first whether the student needs a step-free route
 *                   (lift) or is fine with the stairs. Same fields as above.
 *
 * EXCEPTION: all four routes are now real, walked routes with photos.
 * The Cube and Library: photos taken on site; the Library is on the 2nd floor of The Cube (lift only).
 * Event Space: photos taken on site (lift route only).
 * Service Hub: Its steps and
 * photos were shared by classmates in the course group chat (originally made
 * for their own wayfinding prototype) and are credited on screen via `credit`.
 *
 * Floors 2 and 3 of the building are not used by the university
 * (see NOT_SRH_FLOORS); they are shown greyed out.
 */
window.NOT_SRH_FLOORS = ["2", "3"];

// The walk from the main building to The Cube (shared by The Cube and the Library routes)
const OUTDOOR_TO_CUBE = [
  { dir: "door",     text: "Leave the main building through the sliding glass doors.", photo: "photos/cube-1.jpg", photoAlt: "Sliding glass entrance doors seen from inside the main building" },
  { dir: "straight", text: "Outside, follow the cobblestone path along the building.", photo: "photos/cube-2.jpg", photoAlt: "Cobblestone path running along the main building towards a tall white building" },
  { dir: "straight", text: "Keep going past the wooden seats.", photo: "photos/cube-3.jpg", photoAlt: "Wooden block seats on the cobblestone path next to a flower bed" },
  { dir: "straight", text: "Ahead is The Cube: the grey building with the “srh” sign.", photo: "photos/cube-4.jpg", photoAlt: "Grey building with a large srh sign and “Campus Berlin” on its side" },
  { dir: "straight", text: "Walk along The Cube towards its glass doors.", photo: "photos/cube-5.jpg", photoAlt: "Path between a white brick wall and The Cube, with glass doors ahead on the right" },
  { dir: "right",    text: "The entrance is on the right, opposite the white building with the orange “srh”.", photo: "photos/cube-6.jpg", photoAlt: "White brick building with an orange srh sign on the left and The Cube on the right" },
  { dir: "door",     text: "Go through the open glass door into The Cube.", photo: "photos/cube-7.jpg", photoAlt: "Open glass door of The Cube with the stage visible inside" },
];

window.DESTINATIONS = [
  { id: "cube",  name: "The Cube",                de: "The Cube",                    icon: "cube",  card: "photos/card-cube.jpg" },
  { id: "lib",   name: "Library · The Cube",      de: "Bibliothek · The Cube",       icon: "book",  card: "photos/card-lib.jpg" },
  { id: "event", name: "Event Space · 5th floor", de: "Veranstaltungs\u00ADraum · 5. OG", icon: "event", card: "photos/card-event.jpg" },
  { id: "service", name: "Service Hub · 1st floor", de: "Service Hub · 1. OG",        icon: "service", card: "photos/card-service.jpg" },
];

window.ROUTES = {
  cube: {
    // Real route with photos taken on site. The Cube is a separate building: the route leaves the main building.
    real: true,
    credit: "Route and photos taken on site.",
    time: "~4 min", dist: "~200 m outside",
    map: { path: [[150, 192], [205, 192], [205, 69], [222, 69]], floor: "Cube", label: "The Cube", outside: true },
    steps: OUTDOOR_TO_CUBE.concat([
      { dir: "arrive", text: "You’re in The Cube: the big hall with the stage.", photo: "photos/cube-9.jpg", photoAlt: "Hall inside The Cube with rows of white chairs, a stage and a grey curtain" },
    ]),
  },
  lib: {
    // Real route: same outdoor walk as The Cube, then the lift to the 2nd floor of The Cube.
    real: true,
    credit: "Route photos taken on site.",
    time: "~6 min", dist: "~200 m + lift",
    map: { path: [[150, 192], [205, 192], [205, 69], [222, 69]], floor: "2", label: "The Cube", outside: true },
    steps: OUTDOOR_TO_CUBE.concat([
      { dir: "straight", text: "Walk past the stage, along the grey curtain, to the corridor at the back.", photo: "photos/cube-8.jpg", photoAlt: "Hall with chairs and a stage; a corridor opens at the back right beside a grey curtain" },
      { dir: "straight", text: "Follow the orange stairs-and-lift sign down the corridor. The floor plan shows the Library on floor 2.", photo: "photos/lib-1.jpg", photoAlt: "Corridor with an orange stairs and lift sign and a floor plan of The Cube on the wall" },
      { dir: "lift",     text: "Take the lift.", photo: "photos/lib-2.jpg", photoAlt: "Closed steel lift door in a concrete wall" },
      { dir: "lift",     text: "Press 2 and ride up to the 2nd floor.", photo: "photos/lib-3.jpg", photoAlt: "Lift panel with the buttons 0, 1 and 2" },
      { dir: "arrive",   text: "You’ve reached the Library on the 2nd floor.", photo: "photos/lib-4.jpg", photoAlt: "Library shelves full of books behind a long reading table" },
    ]),
  },
  event: {
    // Real route with photos taken on site. Lift only: no photos of the stairs yet.
    real: true,
    credit: "Route and photos taken on site.",
    time: "~3 min", dist: "by lift",
    map: { path: [[150, 192], [150, 110], [150, 55], [255, 55]], floor: "5" },
    steps: [
      { dir: "straight", text: "Walk past the reception desk to the glass door at the back.", photo: "photos/event-lift-1.jpg", photoAlt: "Entrance hall with the reception desk on the right and a glass door at the back" },
      { dir: "door",     text: "Go through the glass door next to the big “srh” wall.", photo: "photos/event-lift-2.jpg", photoAlt: "Glass door in a concrete wall, next to a white wall with the orange srh logo" },
      { dir: "right",    text: "In the hall, the lifts are on the right.", photo: "photos/event-lift-3.jpg", photoAlt: "Long hall with a light stone floor and lift doors on the right" },
      { dir: "lift",     text: "Take the lift.", photo: "photos/event-lift-4.jpg", photoAlt: "Open steel lift" },
      { dir: "lift",     text: "Press 5 and ride up to the 5th floor.", photo: "photos/event-lift-5.jpg", photoAlt: "Lift panel showing floor 5 and the buttons −1 to 5" },
      { dir: "straight", text: "Leave the lift at “OG 5”.", photo: "photos/event-lift-6.jpg", photoAlt: "View out of the lift onto a landing marked OG 5" },
      { dir: "door",     text: "Walk past the stairwell to the glass double door at the end and go through.", photo: "photos/event-lift-7.jpg", photoAlt: "5th floor landing with lifts on the left and a glass double door at the end" },
      { dir: "arrive",   text: "The big open hall with the stage is the Event Space.", photo: "photos/event-lift-8.jpg", photoAlt: "Large open hall with a wooden floor, a stage and tall windows" },
    ],
  },
  service: {
    // Real route with photos, shared by classmates (see the note at the top of this file).
    real: true,
    credit: "Route and photos shared by classmates in the course group chat.",
    time: "~3 min", dist: "1 floor up",
    map: { path: [[150, 192], [150, 110], [150, 55], [45, 55]], floor: "1" },
    steps: [
      { dir: "straight", text: "Walk through the café to the orange “Service Hub” sign.", photo: "photos/service-1.jpg", photoAlt: "Café with long tables; an orange “Service Hub” sign hangs at the far end" },
      { dir: "door",     text: "Go through the door under the “Service Hub” sign into the corridor.", photo: "photos/service-2.jpg", photoAlt: "Orange “Service Hub” sign above an open door" },
      { dir: "left",     text: "Turn left at the big “B”.", photo: "photos/service-3.jpg", photoAlt: "Concrete wall with a large letter B and a “Service Hub” sign pointing left" },
      { dir: "straight", text: "Follow the “Service Hub” sign through the glass door to the stairs.", photo: "photos/service-4.jpg", photoAlt: "Corridor with a “Service Hub” sign and a glass door at the end" },
      { dir: "up",       text: "Take the stairs next to the lifts up to the 1st floor.", photo: "photos/service-stairs.jpg", photoAlt: "Stairwell door marked EG with a floor plan of building B" },
      { dir: "left",     text: "At the top, turn left towards the “Service Hub” sign.", photo: "photos/service-7.jpg", photoAlt: "1st floor landing marked OG 1 with a “Service Hub” sign on the left" },
      { dir: "door",     text: "Go through the glass door.", photo: "photos/service-8.jpg", photoAlt: "Glass double door next to a large “Service Hub” sign" },
      { dir: "arrive",   text: "The open area with the “Service Hub” sign is your destination.", photo: "photos/service-9.jpg", photoAlt: "Open office area with desks and a “Service Hub” sign" },
    ],
    stepFree: {
      time: "~3 min", dist: "by lift",
      steps: [
        { dir: "straight", text: "Walk through the café to the orange “Service Hub” sign.", photo: "photos/service-1.jpg", photoAlt: "Café with long tables; an orange “Service Hub” sign hangs at the far end" },
        { dir: "door",     text: "Go through the door under the “Service Hub” sign into the corridor.", photo: "photos/service-2.jpg", photoAlt: "Orange “Service Hub” sign above an open door" },
        { dir: "left",     text: "Turn left at the big “B”.", photo: "photos/service-3.jpg", photoAlt: "Concrete wall with a large letter B and a “Service Hub” sign pointing left" },
        { dir: "straight", text: "Follow the “Service Hub” sign through the glass door to the lifts.", photo: "photos/service-4.jpg", photoAlt: "Corridor with a “Service Hub” sign and a glass door at the end" },
        { dir: "lift",     text: "Call one of the two lifts.", photo: "photos/service-5.jpg", photoAlt: "Two steel lift doors" },
        { dir: "lift",     text: "Press 1 and ride up to the 1st floor.", photo: "photos/service-6.jpg", photoAlt: "Lift button panel with floors −1 to 5" },
        { dir: "left",     text: "Leave the lift and turn left towards the “Service Hub” sign.", photo: "photos/service-7.jpg", photoAlt: "1st floor landing marked OG 1 with a “Service Hub” sign on the left" },
        { dir: "door",     text: "Go through the glass door.", photo: "photos/service-8.jpg", photoAlt: "Glass double door next to a large “Service Hub” sign" },
        { dir: "arrive",   text: "The open area with the “Service Hub” sign is your destination.", photo: "photos/service-9.jpg", photoAlt: "Open office area with desks and a “Service Hub” sign" },
      ],
    },
  },
};
