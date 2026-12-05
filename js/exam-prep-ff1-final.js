/**
 * Fire Fighter I — Final Exam class handout (Hartford County Regional Fire School).
 *
 * 120 questions transcribed from 15 scanned pages of a graded copy of the
 * Fire Fighter I Final Exam handed out in class. The answer letter for each item was
 * read from the grader's blue ink, by these rules:
 *   - a letter highlighted in blue is the answer, even when a different
 *     letter is circled (the circle was the wrong pick);
 *   - a blue check mark next to the question means the circled letter is
 *     the answer.
 * Every item records which of the two marks gave its letter. The answers are
 * the graded paper's, not independently verified.
 *
 * Registered as a fourth exam of the Fire Fighter I exam-prep source so it
 * shows up in study, the book-exam checklist, and Build a practice test.
 */
(function () {
  "use strict";

  var bank = globalThis.ExamPrepBank.createExam({
    source: globalThis.ExamPrepBank.FIRE_FIGHTER_1_SOURCE,
    examId: "ff1-academy-final",
    examLabel: "Fire Fighter I — Final Exam (class handout)",
    shortLabel: "Final Exam (class handout)",
    idPrefix: "ff1-final"
  });

  // Scanned page each question is printed on (pages hold 7 to 9 questions).
  var PAGE_STARTS = [1, 9, 17, 25, 33, 42, 50, 58, 66, 74, 83, 91, 99, 108, 116];
  function pageOf(n) {
    var page = 1;
    PAGE_STARTS.forEach(function (start, index) { if (n >= start) page = index + 1; });
    return page;
  }

  // [number, question, A, B, C, D, answer, mark]
  // mark "h" = blue highlight on the answer letter; "c" = blue check mark
  // beside the question, answer is the circled letter.
  var rows = [
    [1, "The _____ communicates the purpose and goals of the department both to its firefighters and to the public.", "mission statement", "vision statement", "value statement", "department motto", "A", "c"],
    [2, "The _____ symbolizes ranks in the fire service.", "Maltese Cross", "chief’s bugle", "star", "stripe", "B", "c"],
    [3, "_____ are developed by nongovernmental organizations and their adoption is voluntary.", "Standards", "Codes", "Policies", "Regulations", "A", "c"],
    [4, "The PASS device sounds an alarm if the firefighter activates it or if the device does not detect motion for _____.", "10 seconds", "30 seconds", "45 seconds", "60 seconds", "B", "c"],
    [5, "The _____ inspects businesses and enforces public safety laws and fire codes.", "fire marshal", "fire inspector", "fire investigator", "fire and life safety educator", "A", "c"],
    [6, "According to NFPA the leading cause of fireground injuries in 2020 was _____.", "overexertion/strain", "extreme weather", "exposure to chemicals", "exposure to fire products", "A", "c"],
    [7, "_____ is a nationally recognized plan to establish command and control of emergency incidents.", "PCS", "RCS", "ICS", "NCS", "C", "c"],
    [8, "_____ is characterized by reexperiencing the event and overresponding to stimuli that recalls the event.", "Compassion fatigue", "CISM", "PTSD", "Secondary stress disorder", "C", "c"],
    [9, "Safety during an emergency response must begin _____.", "when the safety officer arrives", "upon arrival at the incident", "before there is an actual response", "when something goes wrong", "C", "c"],
    [10, "_____ is brief and consists of taking a few minutes to rest, hydrate, and change the SCBA bottle before getting back to work.", "Restoration", "Recycling", "Medical evaluation", "Rehabilitation", "B", "h"],
    [11, "Structural firefighting protective coats consist of three layers: the outer shell, the moisture barrier, and the _____.", "chemical barrier", "thermal barrier", "quilted inner layer", "CBRN-resistant layer", "B", "h"],
    [12, "According to NFPA 1851, advanced cleaning of PPE should be performed _____.", "weekly", "every 6 months", "monthly", "before every shift", "B", "h"],
    [13, "Carbon monoxide, hydrogen cyanide, and phosgene are three gases commonly present in _____.", "smoke", "flames", "appliances", "water vapor", "A", "c"],
    [14, "An atmosphere with an oxygen concentration of _____ is considered oxygen deficient.", "up to 21%", "36% or less", "less than 19.5%", "24.5% or less", "C", "c"],
    [15, "An SCBA is required to have a _____, which must be visible to the user while wearing the face piece, enabling the user to constantly monitor the amount of air in the air cylinder.", "face piece display", "screen reader", "heads-up display", "front view display", "C", "h"],
    [16, "The most commonly used bands for public safety communication are _____.", "VHF and DHF", "DHF and UHF", "VHF and UHF", "FCC and DHF", "C", "c"],
    [17, "_____ minimizes confusion by ensuring that each individual at an incident reports to only one supervisor so that important messages are communicated to the correct person.", "Unity of command", "Incident command", "Span of control", "Chain of command", "A", "h"],
    [18, "A(n) _____ is a computer system that keeps a detailed record of every incident and activity that occurs.", "critical equipment system", "incident recorder", "incident logging system", "activity logging system", "D", "h"],
    [19, "Fire department _____ and dispatch protocols dictate the type and number of units to dispatch to each category of incident.", "first responders", "SOGs", "SOPs", "ICs", "C", "h"],
    [20, "Many fire departments use the acronym _____ to report a mayday.", "PHYSDAP", "LUNAR", "SOS", "CAN", "B", "c"],
    [21, "A(n) _____ is made up of atoms that are chemically bonded together.", "isotope", "molecule", "unstable reaction", "element", "B", "h"],
    [22, "A _____ has sufficient fuel for fire growth but has a limited amount of oxygen available.", "combustion-free fire", "hydrogen-fed fire", "carbon-fed", "ventilation-limited fire", "D", "h"],
    [23, "Applying water to _____ fires will result in violent explosions.", "Class A", "Class B", "Class C", "Class D", "D", "c"],
    [24, "The critical temperature for a flashover to occur is _____.", "about 450°F", "nearly 750°F", "approximately 1000°F", "at least 1200°F", "C", "h"],
    [25, "_____ chemical reactions absorb heat.", "Exothermic", "Neurothermic", "Endothermic", "Oxithermic", "C", "h"],
    [26, "A(n) _____ is a violent and pressurized release of energy.", "fireball", "BLEVE", "explosion", "HIT", "C", "h"],
    [27, "A _____ is essentially all other loads in a building, including people, furniture, or equipment, as well as natural forces, such as snow, wind, and rain.", "live load", "dead load", "natural load", "manmade load", "A", "c"],
    [28, "A combination of two or more metals is known as a(n) _____.", "metal variety", "metallurgy", "alloy", "iron ore", "D", "h"],
    [29, "The beams that hold up a floor are called _____.", "studs", "load bearers", "joists", "floor assemblies", "D", "h"],
    [30, "_____ construction is the most fire-resistive category of building construction.", "Type I", "Type V", "Type II", "Type D", "A", "c"],
    [31, "In a _____ construction building, the exterior walls consist of masonry construction and the interior walls, columns, beams, floor assemblies, and roof structure are made of wood.", "Type II", "Type III", "Type IV", "Type V", "C", "h"],
    [32, "_____ refers to newer buildings constructed since 1970 that incorporate light-weight construction techniques and engineered wood components.", "Free standing construction", "Archetypical construction", "Legacy construction", "Contemporary construction", "D", "h"],
    [33, "When carrying long tools, the head of the tool should be _____.", "down toward the ground", "pointing upward", "straight forward", "held in the firefighter’s hand", "A", "c"],
    [34, "A specialized prying tool made of flat steel with prying ends suitable for performing forced entry is called a _____.", "Halligan bar", "Clemens bar", "flat bar", "crowbar", "C", "h"],
    [35, "A(n) _____ is a small, hand-operated winch used for lifting or moving heavy objects.", "air bag", "hydraulic spreader", "jack", "come along", "D", "h"],
    [36, "In addition to making or controlling openings to influence ventilation, firefighters can use hydraulic or _____ ventilation to direct the flow of fresh air and combustion gases.", "forcible", "controlled", "mechanical", "opened", "C", "c"],
    [37, "A _____ is used to tighten or loosen a fire hose coupling.", "hydrant wrench", "speed wrench", "spanner wrench", "pipe wrench", "C", "c"],
    [38, "_____ is designed to carry the weight of only one person and to be used only one time.", "Webbing", "Utility rope", "Escape rope", "Life safety rope", "C", "h"],
    [39, "_____ is made of individual fibers twisted into strands.", "Fiber rope", "Laid rope", "Strand rope", "Braided rope", "B", "h"],
    [40, "Life safety rope that is no longer usable must be _____.", "designated for training purposes only", "clearly marked as downgraded and kept for utility use", "donated to another fire department in need", "stored until it can be repaired and placed back in service", "B", "c"],
    [41, "A dynamic rope is designed to _____ than a static rope when it is loaded.", "stretch less", "break quicker", "be longer", "stretch more", "D", "c"],
    [42, "Twisted rope is also referred to as _____.", "braided rope", "laid rope", "kernmantle", "intertwined rope", "B", "h"],
    [43, "NFPA _____ is the standard for Aircraft Rescue and Firefighting Vehicles, Automotive Fire Apparatus, Wildland Fire Apparatus, and Automotive Ambulances.", "470", "1010", "1003", "1900", "D", "c"],
    [44, "The colored background for a _____ extinguisher is a red square.", "Class ABC", "Class A", "Class C", "Class B", "D", "c"],
    [45, "A portable extinguisher with a black hexagon on the label could be found in a _____.", "commercial garage", "Tesla plant", "commercial kitchen", "textile factory", "C", "c"],
    [46, "When quickly selecting a fire extinguisher for use on a sofa fire, the _____ would be the appropriate shape and color combination.", "green square", "yellow circle", "black diamond", "green triangle", "D", "h"],
    [47, "An advantage of water mist fire extinguishers is that they _____.", "are safe to use on Class C fires", "can be used on Class K fires", "can be used from a distance of 20 feet or more", "have contents that will not freeze at temperatures below 32˚F", "A", "h"],
    [48, "_____ is a chemical compound that is stored in fine granular or powdered form and used to extinguish Class D fires.", "Sodium bicarbonate", "Dry powder", "Carbon dioxide", "Dry chemical", "B", "h"],
    [49, "The water distribution system delivers water from the treatment through a complex network of underground pipes called a _____.", "single pump system", "ground distributor system", "subsidiary main", "water main", "D", "h"],
    [50, "The minimum usable residual pressure necessary to reduce the risk of damage to underground water mains or pumps by collapse and prevent damage to the fire engine pump is _____.", "2 psi", "12 psi", "20 psi", "32 psi", "C", "h"],
    [51, "Elevation pressure is sometimes referred to as _____.", "gravity pressure", "head pressure", "residual pressure", "friction pressure", "B", "h"],
    [52, "For every 10 ft of elevation, the discharge pressure on a fire pump must be increased by _____.", "2.44 psi", "4.34 psi", "5.43 psi", "6.34 psi", "B", "c"],
    [53, "NFPA 291 recommends that fire hydrants should be flow-tested _____.", "every 5 years", "every 3 years", "every 2 years", "at least annually", "A", "h"],
    [54, "Per NFPA, a hydrant with a(n) _____ bonnet would flow between 500 and 999 gpm.", "blue", "green", "orange", "red", "C", "h"],
    [55, "A _____ hose is considered a medium-diameter hose.", "4 in.", "2½ in.", "1¾ in.", "1½ in.", "B", "c"],
    [56, "A nozzle that allows firefighters to shut off the flow, unscrew the nozzle tip, and then add more lengths of hose to extend the hose without shutting off the valve at the engine is called a _____.", "fog nozzle", "breakaway fire nozzle", "straight stream nozzle", "solid stream nozzle", "B", "c"],
    [57, "The three types of _____ nozzles are fixed-gallonage, adjustable-gallonage, and automatic-adjusting.", "straight stream", "solid stream", "smoothbore stream", "fog stream", "D", "h"],
    [58, "A _____ is attached to a fire hydrant outlet so that the attack engine can connect to the water supply, and then a second engine can connect to provide additional pressure without first disconnecting the attack engine’s supply.", "clapper valve", "water thief", "four-way hydrant valve", "ball valve", "C", "c"],
    [59, "NFPA _____ includes procedures for the inspection and testing of fire service hose.", "1948", "1951", "1962", "1971", "C", "h"],
    [60, "A disadvantage of a metal ladder is that it _____.", "is relatively light in weight", "has a higher cost", "conducts electricity", "may be combustible", "C", "c"],
    [61, "_____ are aerial devices that deliver streams of water and contain high-capacity pre-piped waterways.", "Flow towers", "Tiller trucks", "Elevated platforms", "Water towers", "D", "h"],
    [62, "A 24-foot extension ladder should have _____ firefighter(s) on it at one time.", "only 1", "no more than 2", "3 or fewer", "a maximum of 4", "B", "c"],
    [63, "The safest way get tools up a ladder is to _____.", "tie a harness for the tool and carry it up using both hands on the rungs", "slide the tool up the beam while grabbing the rung with the other hand", "carry the tool in one hand while grabbing the rungs with the other hand", "hoist the tool rather than have a firefighter carry it up the ladder", "D", "h"],
    [64, "A _____ is piece of equipment worn as a belt, which has a carabiner clip attached to it that the firefighter can attach to a rung or a solid object when working on an elevated surface.", "leg lock", "ladder belt", "ladder line", "safety belt", "B", "c"],
    [65, "A(n) _____ is an engine used to pump water to an attack engine using supply lines.", "supply engine", "attack engine", "quick-attack pumper", "dual-action pumper", "A", "c"],
    [66, "The _____ is the only load that should be used with LDH.", "horseshoe hose load", "flat hose load", "accordion hose load", "combination hose load", "B", "c"],
    [67, "One advantage of a(n) _____ is that hose from all sections of the hose bed can be laid out as a single hose line by coupling the end of the last length of hose in one bed to the beginning of the first length of hose in the next bed.", "combination hose load", "horseshoe hose load", "flat hose load", "accordion hose load", "A", "h"],
    [68, "The _____ avoids the need to maneuver the hose line around obstacles, helps prevent sharp kinks, and avoids the need to drag the hose on the ground.", "preconnected flat hose load", "combination hose load", "minuteman hose load", "triple-layer hose load", "C", "h"],
    [69, "Successful hose advancement relies on teamwork, such as the _____ feeding more hose into the building as resistance is encountered in advancing hose line through a building involved in fire.", "attack engine driver/operator", "incident commander", "firefighter at the nozzle", "firefighter at the door", "D", "c"],
    [70, "A _____ is a vertical pipe that connects a water supply to hose outlets in a multilevel building.", "standpipe", "sprinkler main", "fire department connection", "water main", "A", "c"],
    [71, "The area where debris will fall if a structure collapses is called the _____.", "debris field", "collapse field", "collapse zone", "debris zone", "C", "c"],
    [72, "The four types of fire attack used to conduct an offensive operation are direct, indirect, combination, and _____.", "follow-up", "transferred", "transitional", "residual", "C", "h"],
    [73, "There are three main types of master stream appliances: deck guns, portable monitors, and _____.", "elevated stream devices", "fixed fog devices", "plateau stream devices", "consolidated nozzles", "A", "h"],
    [74, "The spreading of the fire to adjacent areas from the seat of the fire is called _____.", "fire extension", "flux exposure", "heat flux", "heat transfer", "A", "h"],
    [75, "The hose coupling or couplings that connect to an automatic sprinkler system is called a _____.", "first door connector", "fire detour coupling", "fire department coupling", "fire department connection", "D", "c"],
    [76, "The _____ is the room or general area where the fire started.", "area of origin", "ignition area", "burn room", "point of origin", "A", "c"],
    [77, "A(n) _____ requires speed of entry as the priority.", "fire alarm with no smoke on arrival", "odor investigation", "working fire", "EMS call with a minor complaint", "C", "c"],
    [78, "_____ overhead doors are one large panel made of wood or sheet metal that remain flat and tilt upward when opened.", "Slat", "Tilt-up", "Rolling steel", "Sectional", "B", "c"],
    [79, "Double-pane windows are made of _____.", "tempered glass", "laminated glass", "plate glass", "annealed glass", "D", "h"],
    [80, "A prying/spreading tool used for forcible entry is a _____.", "bolt cutter", "mallet", "screwdriver", "Kelly tool", "D", "c"],
    [81, "The _____ of a door system is the hardware, including the doorknob, handle, or push bar used to latch and unlatch a door, that physically holds the door shut within its frame.", "door set", "lockset", "latch set", "frame set", "B", "c"],
    [82, "The disadvantage of the _____ is that it requires a lot of cutting time.", "rotary cut", "triangle box cut", "rectangle box cut", "shackle cut", "C", "c"],
    [83, "A _____ is a door made of solid wood panels that are fit together to look and feel almost like a single, solid piece of wood.", "wooden-core door", "split core door", "solid-core door", "hollow-core door", "C", "c"],
    [84, "A(n) _____ is a fire that has sufficient fuel for fire growth but has a limited amount of oxygen available so it does not burn as rapidly as it would with an unlimited supply of oxygen.", "fuel-limited fire", "ventilation-limited fire", "smoke-filled fire", "exhaust fire", "B", "h"],
    [85, "The simple act of _____ after entering will limit the air supply to the fire and slow the fire growth until a crew is ready to make access to the building and perform a coordinated fire attack.", "opening windows", "taking out windows", "staying low", "closing the door", "D", "c"],
    [86, "A cooler fire produces a slower, _____ smoke flow.", "lucid", "laminar", "lethargic", "livid", "B", "h"],
    [87, "_____ construction describes buildings with exterior walls that consist of masonry construction and interior walls, columns, beams, floor assemblies, and a roof structure that are made of wood.", "Type I", "Type II", "Type IV", "Type V", "C", "h"],
    [88, "When breaking a window from a ladder, the ladder should be positioned to the _____.", "downwind side with the tip of the ladder even with the bottom of the window", "upwind side with the tip of the ladder even with the bottom of the window", "downwind side with the tip of the ladder even with the top of the window", "upwind side with the tip of the ladder even with the top of the window", "D", "h"],
    [89, "_____ can move several thousand cubic feet of air per minute and is effective in clearing both heat and smoke from a fire room.", "Hydraulic ventilation", "Negative-pressure ventilation", "Natural ventilation", "Positive-pressure ventilation", "A", "c"],
    [90, "A(n) _____ identifies the areas to be searched, the priorities for searching different areas, the number of search teams required, and any additional actions needed to support the search and rescue activities.", "occupancy plan", "search and rescue plan", "incident access plan", "RECEO-VS", "B", "h"],
    [91, "When there is no possibility of saving either lives or property, _____ risk is acceptable.", "limited", "moderate", "no", "high", "C", "c"],
    [92, "A _____ is a quick search of a structure to locate any potential victims who are in danger.", "priority search", "primary search", "secondary search", "vent-entry search", "B", "c"],
    [93, "The _____ is a search method in which all members of the search team cover the same area at the same time.", "team search method", "oriented search method", "oriented-vent-enter-isolate-search method", "standard search method", "D", "h"],
    [94, "The term _____ is generally applied to situations where the rescuer physically removes the victim from the dangerous area.", "salvage", "overhaul", "search", "rescue", "D", "h"],
    [95, "Three or four firefighters using two ladders may be needed to rescue _____ from a window.", "very tall or heavy adults", "extra-large pets", "small, scared children", "a pregnant woman", "A", "c"],
    [96, "_____ ensures that a fire is completely extinguished by finding, exposing, and suppressing any smoldering or hidden pockets of fire in an area that has been burned after visible fire has been suppressed.", "Fire watch", "Secondary loss", "Overhaul", "Salvage", "C", "c"],
    [97, "Firefighters should disturb as little as possible in or near the _____ until a fire investigator determines the cause of the fire and gives permission to clear the area.", "area of origin", "bedrooms", "inside of the property", "area of occupancy", "A", "c"],
    [98, "_____ have an internal disk the same diameter as the pipe that either blocks the pipe and prevents water from flowing into the system or is rotated to allow the water to flow past it.", "Sprinkler stops", "Butterfly valves", "Post indicator valves", "Outside screw and yoke valves", "B", "c"],
    [99, "Firefighters need to open walls and ceilings in the fire area to find hidden fire in _____.", "unburned spaces", "lower levels", "upper levels", "void spaces", "D", "c"],
    [100, "The objective of _____ is to find and extinguish any fires that could still be burning after a fire is brought under control.", "suppression", "salvage", "ventilation", "overhaul", "D", "h"],
    [101, "A risk–benefit analysis is a key decision-making tool that _____.", "the general staff use for locating resources", "only the incident commander is allowed to use", "the incident safety officer assigns to a specific firefighter", "all firefighters, officers, and chiefs use to reduce firefighter deaths and injuries", "D", "c"],
    [102, "A _____ is an accountability check or roll call taken by a supervisor at an emergency incident.", "personnel action report", "personnel accountability report", "personal accountability report", "personal action report", "B", "h"],
    [103, "After issuing a mayday call for assistance, the firefighter in distress should _____.", "initiate skip breathing", "open the emergency bypass valve on their SCBA", "activate their PASS device", "toss hand tools out of a window to gain attention of incoming rescuers", "C", "c"],
    [104, "A buddy breather is also referred to as a(n) _____.", "PASS device", "universally compatible face piece", "EBSS", "heads-up display", "C", "c"],
    [105, "The radio communication term _____ is universally used to indicate that a firefighter is in trouble.", "SOS", "HELP", "MAYDAY", "PAR", "C", "c"],
    [106, "The heat stress index combines _____ to measure the degree of heat stress.", "hydration level and age of the firefighter", "the time of day and the season of year", "high temperature and wind", "temperature and relative humidity", "D", "h"],
    [107, "At high-rise fires, the rehabilitation area is often located _____.", "in the lobby of the building", "on the A-side outside of the building near the entrance", "two or three floors above the fire", "two or three floors below the fire", "D", "c"],
    [108, "Painful muscle spasm, usually in muscles in the leg or abdomen, that occurs suddenly during or after physical exertion is called _____.", "heat exertion", "heat exhaustion", "heat cramp", "fluid depletion", "C", "h"],
    [109, "Hypothermia is a condition in which the internal body temperature _____.", "is 97°F or lower", "falls below 95°F", "reaches 90°F", "dips below 88°F", "A", "c"],
    [110, "Drinks such as colas, coffee, and tea should be avoided because they contain _____, which acts as a diuretic that causes the body to excrete more water.", "glucose", "maltose", "inhibitors", "caffeine", "D", "c"],
    [111, "_____ are located more than 6 ft above the ground.", "Tree fuels", "Elevated fuels", "Canopy fuels", "Head fuels", "C", "h"],
    [112, "Fuels that ignite easily, such as pine needles and leaves, are called _____.", "fine fuel", "easy burn fuel", "susceptible fuel", "medium fuel", "A", "h"],
    [113, "_____ is fuel that ignites slowly because it has a large diameter, such as large brush or branches.", "Light fuel", "Medium fuel", "Heavy fuel", "Fine fuel", "C", "c"],
    [114, "The acronym “PACE” stands for primary plan, alternative plan, contingency plan, and _____.", "emergency plan", "exit plan", "extinguishment plan", "execution plan", "A", "c"],
    [115, "Direct attack on wildland fires can be undertaken with hand tools if flames are _____.", "smaller than 2 ft", "4 ft or less", "up to 6 ft", "no more than 8 ft", "B", "c"],
    [116, "A(n) _____ creates a single set of incident goals and objectives and fosters mutual communication and cooperation among agencies.", "area command", "united command", "unified command", "incident chief command", "C", "c"],
    [117, "The _____ functions as the representative of command to coordinate with representatives from assisting and cooperating agencies.", "public information officer", "incident safety officer", "logistics chief", "liaison officer", "D", "c"],
    [118, "Personnel functioning within the _____ section perform tactical operations such as fighting the fire, rescuing trapped individuals, and treating injured victims.", "safety", "logistics", "operations", "command", "C", "c"],
    [119, "The individual who initially establishes command must formally announce that fact _____.", "to the police", "to the homeowner", "to the first firefighter he encounters", "over the radio", "D", "c"],
    [120, "The “C” in the acronym RECEO stands for _____.", "confinement of the fire", "complete a secondary size-up", "communicate a response", "call for assistance", "A", "h"]
  ];

  // Items whose marks needed a closer look, or that print something odd.
  var extraNotes = {
    22: "The blue stroke on D is faint; it was confirmed by its color on the scan. A is circled.",
    28: "The blue stroke sits at the top of D, just under the C line. Read as D under the highlight rule; C (alloy) is the usual textbook answer, so confirm with the academy key.",
    29: "The blue stroke sits at the top of D, just under the C line. Read as D under the highlight rule; C (joists) is the usual textbook answer, so confirm with the academy key.",
    31: "C (Type IV) is highlighted. Question 87 asks the same thing with the same highlight. The usual textbook term for this construction is Type III, which is choice B here.",
    72: "The printed line ends “_____.A.” and the first choice, “follow-up”, starts the next line without its letter. Shown as choice A.",
    87: "The highlight on C runs up into the B line. Type III, the usual textbook answer, is not one of the printed choices.",
    88: "This item has both a check mark and a highlight on D, with B circled. The highlight decides it: D.",
    89: "Answer from the check mark, so the circled A (Hydraulic ventilation) stands. Positive-pressure ventilation is the usual textbook answer, so confirm with the academy key.",
    109: "Answer from the check mark, so the circled A stands. Most texts define hypothermia as below 95°F (choice B), so confirm with the academy key.",
    111: "A question mark is penciled in the margin beside this item.",
    112: "The blue stroke on A is faint; it was confirmed by its color on the scan. C is circled."
  };

  var questions = rows.map(function (row) {
    var n = row[0];
    var answer = row[6];
    var page = pageOf(n);
    var how = row[7] === "h"
      ? "Answer read from the blue highlight on letter " + answer + " (scanned page " + page + ")."
      : "Answer read from the blue check mark beside the question; " + answer + " is the circled letter (scanned page " + page + ").";
    var notes = [how];
    if (extraNotes[n]) notes.push(extraNotes[n]);
    return bank.item({
      n: n,
      question: row[1],
      choices: bank.choices(row[2], row[3], row[4], row[5]),
      answer: answer,
      eligible: true,
      status: "source_imported",
      references: [],
      notes: notes,
      original: n + ". " + row[1] + " A) " + row[2] + " B) " + row[3] + " C) " + row[4] + " D) " + row[5]
    });
  });

  bank.register(questions, {
    id: "ff1-academy-final",
    shortLabel: "Final Exam (class handout)",
    subtitle: "Hartford County Regional Fire School class handout — 120 questions",
    itemCount: 120,
    answerNote: "Answer letters come from a graded copy of the exam: a blue-highlighted letter is the answer, and a blue check mark beside a question means the circled letter is the answer. They have not been independently verified.",
    sourceNotes: [
      "This is the Final Exam handed out in the Hartford County Regional Fire School Fire Fighter I class, not an exam from the PTS book. It is listed with the book exams so it can be studied and mixed into practice tests the same way.",
      "Questions 28, 29, 89, and 109 carry marked answers that differ from the usual textbook answer; each item's review note says so."
    ]
  });
})();
