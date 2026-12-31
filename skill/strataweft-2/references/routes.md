# Route planning and traversal checks

[Русский](routes.ru.md) · [Story format](format.md) · [Authoring and decisions](planning.md)

In the Road of Two Bowls people rebuilt a shrine over a valve works. Water blocks the burial gallery four hero heights below. Redirect the water, reach the valve and return. The story event is shared. The approach to that event can change.

| Experiment | Expected outcome |
|---|---|
| Close the channel | Get a pass in the square and use the upper bridge. |
| Close the bridge | Visit the service yard and take the new ramp to the deck control. |
| Remove the ability to redirect the water | Both routes stop. The inspector identifies the first failing action. |
| Reach the far latch | Unlock a shorter return. A shortcut opened from the inside does not count as the second initial entrance. |

A and B lead to the same goal. The unrestricted solution can coincide with either. Changing a label or the colour of a key does not create a new method. Compare actions and changes of access.

## From the interview to a story

1. Record what was built, by whom, how it was used and what changed. Confirm consequential uncertainties together. Which structures survived, how did terrain change, who is allowed to enter today, what must happen, is a return required, and which moves can the hero learn? Supply minor details with reasons.
2. Separate fact, denial and uncertainty. Ruins alone do not imply a working hoist. Two periods alone do not imply time travel. Link working mechanisms to a site and date. The planner reads confirmed `meaning.facts` and the physical building survey.
3. Add special evidence to `exploration` at the story root or `source.exploration` in a draft. State facts, with no pattern IDs. This fragment corresponds to the sites and period of [Letters at low tide](../examples/routes/tidal.json).

```json
{
  "exploration": {
    "facts": [
      {
        "site": "port",
        "from": "present",
        "traits": ["tide", "crossing", "port", "ferry"],
        "reason": "The cargo gates open while the tide recedes."
      },
      {
        "site": "archive",
        "from": "present",
        "traits": ["pool", "water", "archive", "cellar", "flooded"],
        "absent": ["portal"],
        "reason": "A flooded pool survives under the archive. The portal was destroyed."
      }
    ],
    "abilities": [
      {"id": "swim", "at": "port", "required": true},
      {"id": "dash", "after": ["swim"]}
    ]
  }
}
```

Use `site` and `reason`, with `traits` and/or explicit exclusions in `absent`. Include an optional period `from` or reference a confirmed `account`. Evidence follows chronological order. Conflicting claims in a single site and period require resolution. Use `catalog --routes --concepts` for the vocabulary. Enter capabilities under `player` and `abilities`, never as site facts.

Supported abilities are `jump2`, `jump3`, `dash`, `dash2`, `grapple`, `swim`, `flight`, `hover`, `shrink`. Do not repeat abilities already present in `player.jumps` or `player.dashes`. Set `start: true` for initial equipment. For learned skills, optionally set a fixed site `at`, prerequisites `after` and compulsory demonstration `required: true`. The proposed learning sequence adds intermediate requirements. The third jump requires the second, and the second dash requires the first. Cycles block approval.

Omit `links` and `actions` for automatic planning. Supplied lists, even `[]`, are author decisions. A fixed action list disallows new local mechanisms and lessons. Annexes and closed areas have explicit exceptions. Do not copy internal `exploration.generated` bookkeeping into a new story. These digests distinguish generated lists during review.

## Try it locally

Run in the skill directory using Node.js 18 or newer. Choose unused output names.

```sh
node scripts/world.js catalog --routes --audit
node scripts/world.js catalog --routes --id timed-gate
node scripts/world.js example --routes
node scripts/world.js demo --routes --out routes.html
node scripts/world.js example tidal --out tide.story.json
node scripts/world.js review tide.story.json --out tide.review.json --view tide.preview.html
```

Inspect `brief.routes`, `protection`, `changes` and `conflicts`. Show the author the proposed order, mandatory dependencies, approaches, exceptions and corrections. After acceptance, continue with the commands below.

```sh
node scripts/world.js approve tide.review.json --out tide.design.json
node scripts/world.js build tide.design.json --out tide.world.json --view tide.html
node scripts/world.js check tide.world.json
node scripts/world.js inspect tide.world.json --routes
node scripts/world.js inspect tide.world.json --routes --site port --id timed-gate
```

For a revision run `review new.story.json --against tide.design.json --out new.review.json`. The design locks the library and compiler. Keep previous source files and built worlds.

## How decisions flow

Each place is checked against 245 conditions in 132 patterns. The planner uses historical records, activities, access, measured relief, buildings and hero moves. Conditions within a card are conjunctive. Each condition may admit different sets of supporting facts. Evidence strength, complementary patterns, reuse elsewhere and the seed rank viable choices. Repeat a build with the same library and inputs to reproduce the decision.

Each precinct can select up to six complementary roles. They cover the junction, the terrain and movement, a challenge, a return, a secret and a cue. The street approach, lessons, foundations and a possible service exit are separate. Eligible includes alternatives and spatial fit failures. Selected is the final decision. Built requires a physical element or transition. Verified requires a reproducible effect on passage, access or visibility. The 132 positive/negative pairs are separate from the ordinary story corpus.

In a built world, `exploration` contains the library digest, phase, `progression`, `main`, `districts` and `summary`. Coordinates use H, one hero height. See `survey` for measurements, `traits` for evidence, `decisions` for reasons, `elements` and `parts` for objects, `nodes`, `edges`, `marks` for movement. Inspect `audit`, `stages` and `discovery` for executions, access before and after learning, and emergent shortcuts. Include local terrain and dynamic visibility flags when importing. `main.bindings` maps real parent positions to child landings. An importer reading only `snapshots` will miss the new passages.

## Five experiments in the standalone viewer

Open Analysis, choose an area, goal, progression stage and route. Step between commands. “Check from here” uses the current command boundary. Change an ability, access, time or mechanism. The experiment uses the loaded geometry and leaves the source intact. Reset restores the start. In Walk, approach a control, cycle actions with F and use E. Hide the overlay to inspect cues.

- [Road of Two Bowls](../examples/cups.json). Revoke the shared drainage action, then restore it. Compare A and B.
- [Letters at low tide](../examples/routes/tidal.json). Pause after opening the postal gate. Retry from there with one second remaining. Inspect air reserve under the archive.
- [The crane over the chasm](../examples/routes/heights.json). Disable flight for the world mission, then restore it. In the second district, open **Emergent shortcuts** and compare the rooftop crossing with the original path. The ground route remains available while escorting a companion.
- [The weighers’ compact](../examples/routes/charter.json). Check both halves of the credential, the loaded clearance and the broken walkway.
- [The fractured clock](../examples/routes/breach.json). In the second district, compare the triple jump and second dash stages under **Emergent shortcuts**. The early landing had no return path, so the platform now extends after the second dash is learnt. Here the story explicitly permits changing time.

For a district with cues, open **Unmarked sightlines**. The camera shows the approach with roofs on, object highlights off and no path overlays. Drag to look around, compare a signal before and after a command, or listen to a short impact nearby and behind a wall. Select **Back to map** or press Esc to return.

## What was verified

The planner measures travel on the assembled crossings, including discovered detours, and rounds countdown costs up to whole seconds. Waiting for closure consumes the remaining time. Permanent changes persist across district exits. Local timers stop there. An experiment rechecks supports and obstacles for available moves under the new conditions.

Search enumerates reachable discrete states, then works backwards from acceptable endings. It reports a shortest command sequence to a trap. District mechanisms are analysed locally, with verified entrances, exits and completion signals between scopes. Exhausting the search limit leaves an unverified result. Physical checks sweep supports and obstacles. Jump tests vary timing, launch, direction and frame rate at 30, 60 and 120 Hz. The carrier is checked through a full cycle including a missed boarding. Swimming reserves air for exit.

Exhaustive coverage is limited to the discrete model. Free movement uses sampled trajectories and candidate roof and ledge surfaces. Sightline probes and an unmarked visual review cannot replace playtesting. Recheck actual motion, placement, visibility and possible skips in the destination engine.
