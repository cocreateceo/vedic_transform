// The proposed 48-day plan from the 2026-12 implementation handoff
// (10X-Vedic-Implementation.zip, dist/journey.js). Generated from the
// prototype's data so wording matches the reviewed proposal exactly.
//
// Each day names one focus lesson (a step of one practice) and the reason it
// sits there; every day also carries a short regular routine. The program
// owner and a qualified teacher should review this content (see the
// handoff's PRODUCTION.md): edit the data below, not the logic.
//
// Slots map onto the activity registry, and each slot has an occurrence id
// (dNN:window:activity), so a session started from a slot - or a member's
// "I practised on my own" tick - lands on that slot in the completion ledger.

import type { ActivityId } from "./activities";

/** Practice ids used by the plan (the prototype's ids). */
export type PlanPracticeId =
  | "meditation"
  | "breathing"
  | "yoga"
  | "sleep"
  | "gratitude"
  | "sandhya"
  | "mantra"
  | "healing"
  | "brahman"
  | "movement"
  | "nidra"
  | "puja"
  | "manifest"
  | "reset"
  | "dinacharya"
  | "fasting"
  | "dosha"
  | "morning";

/** Plan practice id -> the app's ?practice= token. */
export const PLAN_PRACTICE_TOKEN: Record<PlanPracticeId, string> = {
  meditation: "meditation",
  breathing: "breathing",
  yoga: "yoga",
  sleep: "sleep",
  gratitude: "gratitude-practice",
  sandhya: "sandhya",
  mantra: "mantra",
  healing: "healing",
  brahman: "brahman",
  movement: "movement",
  nidra: "nidra",
  puja: "manasic",
  manifest: "manifestation",
  reset: "thought-reset",
  dinacharya: "dinacharya",
  fasting: "fasting",
  dosha: "dosha",
  morning: "morning-routine",
};

/** Plan practice id -> the registry activity a completion credits. */
export const PLAN_PRACTICE_ACTIVITY: Record<PlanPracticeId, ActivityId> = {
  meditation: "meditation",
  breathing: "breath-reset",
  yoga: "yoga-flow",
  sleep: "sleep-prep",
  gratitude: "gratitude",
  sandhya: "sandhya",
  mantra: "mantra",
  healing: "healing",
  brahman: "brahman",
  movement: "movement",
  nidra: "yoga-nidra",
  puja: "manasic-puja",
  manifest: "manifestation",
  reset: "thought-reset",
  dinacharya: "dinacharya",
  fasting: "fasting-window",
  dosha: "dosha-quiz",
  morning: "morning-core",
};

/** Step names per practice; a lesson is an index into these. */
export const PLAN_LESSONS: Record<PlanPracticeId, readonly string[]> = {
  "meditation": [
    "Arrive",
    "Breath anchor",
    "Body awareness",
    "Open awareness",
    "Return"
  ],
  "breathing": [
    "Settle in",
    "Follow the breath",
    "Release"
  ],
  "yoga": [
    "Mountain Pose",
    "Forward Fold",
    "Downward Dog",
    "Cobra",
    "Warrior II",
    "Tree Pose",
    "Child’s Pose",
    "Corpse Pose"
  ],
  "sleep": [
    "Prepare",
    "Breathe",
    "Release body",
    "Drift",
    "Rest",
    "Seal"
  ],
  "gratitude": [
    "Arrive",
    "A person",
    "A moment",
    "An everyday support",
    "Close with thanks"
  ],
  "sandhya": [
    "Choose a quiet seat",
    "Center",
    "Recite",
    "Sit in silence",
    "Close"
  ],
  "mantra": [
    "Set your intention",
    "Repeat your mantra",
    "Listen"
  ],
  "healing": [
    "Check in",
    "Find support",
    "Notice",
    "Offer kindness",
    "Return"
  ],
  "brahman": [
    "Listen closely",
    "Widen attention",
    "Rest in awareness",
    "Come back"
  ],
  "movement": [
    "Jumping Jacks",
    "Recovery",
    "Bodyweight Squats",
    "Recovery",
    "Push-ups",
    "Recovery",
    "Lunges",
    "Recovery",
    "Plank",
    "Recovery",
    "High Knees",
    "Recovery",
    "Mountain Climbers",
    "Recovery",
    "Burpees",
    "Recovery"
  ],
  "nidra": [
    "Prepare",
    "Sankalpa",
    "Body scan",
    "Breath",
    "Integration",
    "Return"
  ],
  "puja": [
    "Invocation",
    "Seat",
    "Water",
    "Flowers",
    "Incense",
    "Light",
    "Food",
    "Reverence"
  ],
  "manifest": [
    "Name an intention",
    "Visualize",
    "Take one step",
    "Seal"
  ],
  "reset": [
    "Capture",
    "Identify",
    "Observe",
    "Reframe",
    "Act",
    "Seal"
  ],
  "dinacharya": [
    "Wake before sunrise",
    "Warm water",
    "Tongue care",
    "Oil pulling",
    "Wash your face",
    "Nasya",
    "Abhyanga"
  ],
  "fasting": [
    "Record a window",
    "Review the interval"
  ],
  "dosha": [
    "A free morning",
    "A place to rest",
    "Creative work",
    "Learning",
    "A busy afternoon",
    "Movement",
    "A group project",
    "Closing the day"
  ],
  "morning": [
    "Wake up",
    "Hydrate",
    "Breathing",
    "Awareness",
    "Gratitude",
    "Manifestation",
    "Seal"
  ]
};

/** The spoken/written cue for each lesson, parallel to PLAN_LESSONS. */
export const PLAN_CUES: Record<PlanPracticeId, readonly string[]> = {
  "meditation": [
    "Sit comfortably and let your hands rest. Soften your gaze or close your eyes.",
    "Feel the air move at the tip of your nose. Let each breath find its own rhythm.",
    "Feel where you meet the chair or cushion. Rest your attention on one sensation at a time.",
    "Notice the sounds, sensations and thoughts that pass through. Let each one come and go.",
    "Feel the ground beneath you. Slowly open your eyes and notice the light around you."
  ],
  "breathing": [
    "Find a comfortable seat. Rest your hands and breathe naturally.",
    "Let the guide show the pace. Return to natural breathing whenever you like.",
    "Let go of the count. Take a moment to notice your natural breath."
  ],
  "yoga": [
    "Tadasana · Stand with both feet grounded and let your arms rest beside you.",
    "Uttanasana · Soften your knees and fold forward from your hips as far as feels comfortable.",
    "Adho Mukha Svanasana · From hands and knees, lift your hips up and back. Keep your knees soft.",
    "Bhujangasana · Lower onto your stomach. Place your hands beside your chest and lift your chest gently.",
    "Virabhadrasana II · Come to standing. Step wide, turn your right foot out, bend your right knee and open your arms.",
    "Vrikshasana · Stand near a support. Balance on your left leg with your right toes on the floor or foot against your calf.",
    "Balasana · Come to kneeling, ease your hips toward your heels and rest your arms forward.",
    "Savasana · Rest on your back with arms and legs supported. Let your breathing return to its natural rhythm."
  ],
  "sleep": [
    "Dim the lights, set the phone aside when ready and arrange your bedding.",
    "Let each breath soften. Follow your own pace whenever you like.",
    "Soften your jaw and shoulders. Feel the weight of your arms and legs.",
    "Imagine a quiet night sky. Allow thoughts to come and go.",
    "Let the room be quiet. Nothing needs your attention right now.",
    "When you are ready, put away the screen and settle into rest."
  ],
  "gratitude": [
    "Pause and notice something you appreciate, however small.",
    "Picture someone whose kindness stayed with you.",
    "Bring a small, good moment back to mind.",
    "Think of something that quietly supports your life.",
    "Let one of those moments linger before moving on."
  ],
  "sandhya": [
    "Settle into a comfortable position. Recall the Gayatri mantra or a prayer you already know.",
    "Let the sounds around you settle. Bring your attention to the next repetition.",
    "Recite at your own pace. Tap once for each repetition.",
    "Let the final sound fade. Notice the stillness.",
    "Offer a quiet word of thanks before returning to your day."
  ],
  "mantra": [
    "Settle into your seat and choose whether to repeat aloud or silently.",
    "Repeat your chosen phrase. Tap once after each repetition.",
    "Rest in the quiet that follows the last repetition."
  ],
  "healing": [
    "Notice what you are feeling. Let it be here without needing to explain it.",
    "Choose a position that feels restful. Notice where your body is supported.",
    "Acknowledge what is here, without asking it to change.",
    "Say quietly, “May I meet this moment with patience.”",
    "Look around the room. Take your time before moving."
  ],
  "brahman": [
    "Rest your attention on one nearby sound.",
    "Include the distant sounds and the space between them.",
    "Notice the awareness in which those sounds appear.",
    "Bring your attention to your hands and the room around you."
  ],
  "movement": [
    "Step or jump your feet apart as your arms rise. Bring them together again.",
    "Recover at your own pace. Next up, Bodyweight Squats.",
    "Sit your hips back as if reaching for a chair. Stand up slowly.",
    "Recover at your own pace. Next up, Push-ups.",
    "Lower and lift as one line. Use a wall or your knees for an easier variation.",
    "Recover at your own pace. Next up, Lunges.",
    "Step back with one foot and soften both knees. Return to standing and alternate.",
    "Recover at your own pace. Next up, Plank.",
    "Support yourself on hands or forearms. Lower your knees whenever you need to rest.",
    "Recover at your own pace. Next up, High Knees.",
    "March in place with alternating knees. Choose a pace that feels steady.",
    "Recover at your own pace. Next up, Mountain Climbers.",
    "From a supported plank, draw one knee forward at a time. Move slowly.",
    "Recover at your own pace. Next up, Burpees.",
    "Bend your knees, set your hands down, step back, step forward and stand. Skip the jump.",
    "Recover at your own pace. Next up, Jumping Jacks."
  ],
  "nidra": [
    "Lie down comfortably. Support your head and knees as needed.",
    "Choose a short intention and repeat it silently.",
    "Notice the sensations in each part of the body.",
    "Feel the natural movement of your abdomen with each breath.",
    "Notice the whole body at once, then return to your intention.",
    "Move your fingers and toes gently. Open your eyes when you are ready."
  ],
  "puja": [
    "Avahana · Picture a welcoming space and invite the divine in a form meaningful to you.",
    "Asana · Imagine offering a place of honor.",
    "Padya · Picture a vessel of clear water offered with care.",
    "Pushpa · Imagine placing a fragrant flower before the divine.",
    "Dhupa · Follow a curl of incense as it rises in your imagination.",
    "Dipa · Hold the image of a softly glowing lamp.",
    "Naivedya · Picture an offering of fruit or a favorite food.",
    "Pranama · Close the offering with a quiet bow of gratitude."
  ],
  "manifest": [
    "Choose something that is meaningful to you.",
    "Picture one ordinary moment in which you act on this intention.",
    "Choose one action small enough to do today.",
    "Repeat your intention quietly and let it rest."
  ],
  "reset": [
    "Write the thought just as it comes to you.",
    "Notice the feeling connected to this thought.",
    "Try saying “I am noticing the thought that…” and let the rest follow.",
    "Look for another honest perspective.",
    "Choose one thing within your control.",
    "Let the words settle. Bring your attention back to the room."
  ],
  "dinacharya": [
    "Notice the morning light. Rise at the time that works for you.",
    "Take a few sips of water if you wish.",
    "Follow your usual oral hygiene routine.",
    "Optional traditional step. Mark it only if already part of your routine.",
    "Take a moment to freshen up.",
    "Optional traditional practice. Follow your own practitioner’s guidance or skip this step.",
    "Allow a few moments for your usual self-massage or simply sit quietly."
  ],
  "fasting": [
    "Use local dates and times for the beginning and end of a past window.",
    "Check the recorded times before adding the window to your journal."
  ],
  "dosha": [
    "What sounds most inviting?",
    "Where would you settle in?",
    "Which part comes naturally?",
    "What helps you learn?",
    "What would you choose for a break?",
    "Which pace appeals today?",
    "What role do you enjoy?",
    "Which evening feels right?"
  ],
  "morning": [
    "Let the first light in. Sit up when you’re ready and say, “I welcome this new day.”",
    "If you have water nearby, take a few unhurried sips. Notice the sensation of each sip.",
    "Let the demonstration guide your breath. Choose a pace that feels easy.",
    "Rest your attention on the sounds around you.",
    "Think of someone who helped you, one good moment and something you have today.",
    "Picture yourself taking one small action that matters to you today.",
    "Bring your hands together or rest them in your lap. Carry your intention into the day."
  ]
};

/** One sentence on why each practice is in the plan. */
export const PRACTICE_REASONS: Record<PlanPracticeId, string> = {
  "meditation": "Returning to one sensation gives you a way to begin again whenever your mind wanders.",
  "breathing": "The moving breath shows where an inhale ends and an exhale begins. Use the pace only while comfortable.",
  "morning": "A familiar cue after waking gives your practice a repeatable starting point. Adjust 5 AM to your own schedule.",
  "yoga": "A familiar starting position lets you notice balance, support and effort as the shape changes.",
  "movement": "A short movement break lets you practise coordination. Use a comfortable variation or choose a rest day.",
  "sleep": "Repeating a quiet evening cue marks the end of activity and gives you time to settle.",
  "gratitude": "A concrete detail makes it easier to remember what mattered to you today.",
  "sandhya": "A time of day can serve as a reminder to pause for a familiar prayer or silence.",
  "mantra": "Pairing a phrase with a bead gives your attention a clear place to return to.",
  "healing": "An unhurried check-in gives you room to notice how you feel and respond kindly.",
  "brahman": "Listening near and far offers a way to explore awareness beyond a single thought.",
  "nidra": "Moving attention through the body lets you explore sensation while resting.",
  "puja": "A sequence of imagined offerings gives devotion a concrete shape, even without objects.",
  "manifest": "A specific intention links a value you care about to an action you can take.",
  "reset": "Writing a thought down makes room to examine the words and choose a response.",
  "dinacharya": "Use the list to remember familiar morning habits. Skip anything unfamiliar or unsuitable.",
  "fasting": "This optional log helps compare times you already recorded. It is never assigned as a daily exercise.",
  "dosha": "This optional reflection explores preferences. It is not a diagnosis or a daily task."
};

export const YOGA_PURPOSE: readonly string[] = [
  "Mountain teaches you to feel both feet at once. Use it as a starting point and a place to return between standing poses.",
  "The fold lets you explore how the hips hinge while the knees stay soft. A short range is enough to learn the movement.",
  "Downward Dog introduces contact through hands and feet together. Notice the change in support as the hips move back.",
  "Cobra lets you explore lifting the chest from the floor while the legs rest. A small lift keeps the movement easy to observe.",
  "Warrior II brings steady feet, a bent front knee and a level reach together. Revisit it to compare the two sides.",
  "Tree lets you practise shifting weight onto one foot. A wall or grounded toes let you explore balance with support.",
  "Child’s Pose gives you a place to pause between movements. Notice where the floor supports you.",
  "Corpse Pose marks the end of the sequence. Rest long enough to notice the difference between effort and stillness."
];
export const MOVEMENT_PURPOSE: readonly string[] = [
  "Jumping jacks combine an arm reach with an outward step. Practise the pattern slowly, then choose a comfortable pace.",
  "A squat rehearses sitting down and standing up. Use a steady chair as a reference for where your hips travel.",
  "A push-up coordinates a press with a steady trunk. The wall version lets you learn the movement with less load.",
  "A reverse lunge lets you practise stepping back, shifting weight and returning to balance on each side.",
  "A plank gives you time to notice how shoulders, hips and legs line up before adding movement.",
  "A slow march practises transferring weight from foot to foot while the opposite arm comes forward.",
  "Mountain climbers add an alternating knee motion to the plank. Practise keeping your hands steady while one leg moves.",
  "A step-back burpee links a bend, a supported position and a return to standing. It is an optional combination of familiar movements."
];

export interface PlanDayEntry {
  theme: string;
  practice: PlanPracticeId;
  lesson: number;
  why: string;
}

/** Day 1..48, index 0 = day 1. */
export const PLAN_DAYS: readonly PlanDayEntry[] = [
  {
    "theme": "Begin with one breath",
    "practice": "meditation",
    "lesson": 1,
    "why": "Before you follow a count, learn where you feel a natural breath. You can return to that same spot whenever your attention wanders."
  },
  {
    "theme": "Make waking easier",
    "practice": "morning",
    "lesson": 0,
    "why": "Yesterday you found an anchor. Pair it with waking up, a moment that already happens every day. Move the suggested time to suit your morning."
  },
  {
    "theme": "Notice a simple sensation",
    "practice": "morning",
    "lesson": 1,
    "why": "Use your first sip of water to practise the same attention you gave your breath. Feel its temperature before putting the cup down."
  },
  {
    "theme": "Stand on steady feet",
    "practice": "yoga",
    "lesson": 0,
    "why": "After three seated starts, find the same quiet attention while standing. This is the starting position for the standing poses ahead."
  },
  {
    "theme": "Find an easy rhythm",
    "practice": "breathing",
    "lesson": 1,
    "why": "You have observed your own breath. Try a short guided rhythm and notice whether returning to your own pace feels better."
  },
  {
    "theme": "Thank someone specific",
    "practice": "gratitude",
    "lesson": 1,
    "why": "Bring your attention to another person. Name one thing they did so your evening entry has a concrete detail."
  },
  {
    "theme": "Look back at week one",
    "practice": "reset",
    "lesson": 0,
    "why": "A week gives you real examples. Write down one thought that made practice easier or harder, in the words you actually used."
  },
  {
    "theme": "Move from the hips",
    "practice": "yoga",
    "lesson": 1,
    "why": "Start with the standing posture from Day 4. Add one small fold so you can feel how your hips and knees move together."
  },
  {
    "theme": "Practise sitting back",
    "practice": "movement",
    "lesson": 2,
    "why": "Yesterday you hinged forward. Today use a small sit-back to notice where your weight goes as your knees bend."
  },
  {
    "theme": "Find a steady base",
    "practice": "yoga",
    "lesson": 4,
    "why": "Day 4 taught you to stand evenly. Days 8 and 9 added a hip hinge and a knee bend. Warrior II now combines a wide stance, one bent knee and a steady gaze. Try both sides."
  },
  {
    "theme": "Rest after standing",
    "practice": "yoga",
    "lesson": 6,
    "why": "After yesterday’s wide stance, try a supported floor position. Notice how your breathing feels when your arms and legs can rest."
  },
  {
    "theme": "Choose one intention",
    "practice": "manifest",
    "lesson": 0,
    "why": "You have tried several ways to start. Name one you want to repeat and the moment in your day when it fits."
  },
  {
    "theme": "Listen beyond the breath",
    "practice": "meditation",
    "lesson": 3,
    "why": "Practise moving attention from the breath to a sound and back. This makes a busy room part of the exercise."
  },
  {
    "theme": "End the week quietly",
    "practice": "sleep",
    "lesson": 2,
    "why": "Compare the tension you notice at bedtime with what you noticed when standing. Let one area soften and record what changed."
  },
  {
    "theme": "Learn the counter",
    "practice": "mantra",
    "lesson": 1,
    "why": "Try one phrase at a time before adding a longer recitation. One tap follows one complete repetition."
  },
  {
    "theme": "Meet a transition",
    "practice": "sandhya",
    "lesson": 1,
    "why": "Use a change in daylight to remember yesterday’s pause. Choose dawn, midday or dusk and settle before reciting."
  },
  {
    "theme": "Notice your hands",
    "practice": "nidra",
    "lesson": 2,
    "why": "You have used the breath and sound as anchors. Follow a single sensation through the body while resting."
  },
  {
    "theme": "Look for support",
    "practice": "healing",
    "lesson": 1,
    "why": "Yesterday you noticed individual areas. Today feel where the floor or chair already supports them."
  },
  {
    "theme": "Try a supported balance",
    "practice": "yoga",
    "lesson": 5,
    "why": "Bring the idea of support into standing. Keep a hand near a wall and begin with both sets of toes down."
  },
  {
    "theme": "March with control",
    "practice": "movement",
    "lesson": 10,
    "why": "After exploring balance on each side, alternate the lifting foot at a relaxed walking pace."
  },
  {
    "theme": "Review the first three weeks",
    "practice": "gratitude",
    "lesson": 2,
    "why": "Recall one specific moment you would have missed without a pause. Use it to choose a practice worth keeping."
  },
  {
    "theme": "Feel the floor with your hands",
    "practice": "yoga",
    "lesson": 2,
    "why": "Start on hands and knees. Notice the contact through your hands before lifting your hips, or remain on all fours."
  },
  {
    "theme": "Find a small lift",
    "practice": "yoga",
    "lesson": 3,
    "why": "Yesterday the hips moved back. Today try a small chest lift while lying face down and notice the different point of support."
  },
  {
    "theme": "Give yourself a kind phrase",
    "practice": "healing",
    "lesson": 3,
    "why": "At the halfway mark, name something that has been difficult. Offer yourself the same patience you would offer a friend."
  },
  {
    "theme": "Notice a recurring thought",
    "practice": "reset",
    "lesson": 2,
    "why": "Use yesterday’s kind tone to notice a thought without immediately acting on it."
  },
  {
    "theme": "Write a second version",
    "practice": "reset",
    "lesson": 3,
    "why": "Return to yesterday’s thought. Keep the facts and try a more balanced description."
  },
  {
    "theme": "Take one practical step",
    "practice": "reset",
    "lesson": 4,
    "why": "Turn the sentence you wrote yesterday into one action small enough for this afternoon."
  },
  {
    "theme": "Make room for rest",
    "practice": "nidra",
    "lesson": 4,
    "why": "After three days of writing, try quiet rest. Notice the whole body at once rather than working through another question."
  },
  {
    "theme": "Listen near and far",
    "practice": "brahman",
    "lesson": 1,
    "why": "Use the wider attention from yesterday to include a nearby sound, a distant one and the quiet between them."
  },
  {
    "theme": "Picture a welcoming place",
    "practice": "puja",
    "lesson": 0,
    "why": "Shift from listening to imagining. Choose a familiar sacred space or a place that feels welcoming."
  },
  {
    "theme": "Offer a flower",
    "practice": "puja",
    "lesson": 3,
    "why": "Add one detail to yesterday’s imagined space. Picture its color and the movement of placing it down."
  },
  {
    "theme": "Follow a flame",
    "practice": "puja",
    "lesson": 5,
    "why": "Keep the same imagined setting. Let the movement of a small flame give your eyes and attention one resting point."
  },
  {
    "theme": "Practise a quiet close",
    "practice": "puja",
    "lesson": 7,
    "why": "End the sequence of offerings with a simple bow. Notice how deliberately closing a practice feels."
  },
  {
    "theme": "Return to a familiar phrase",
    "practice": "sandhya",
    "lesson": 2,
    "why": "Combine the counter from Day 15 with the daily pause from Day 16. One round can be as short as you choose."
  },
  {
    "theme": "Set the sound down",
    "practice": "mantra",
    "lesson": 2,
    "why": "After repeating a phrase, leave time for silence. Notice the moment the last sound disappears."
  },
  {
    "theme": "Choose a morning habit",
    "practice": "dinacharya",
    "lesson": 1,
    "why": "Try attaching one familiar action to waking. Keep the step that fits your life and leave other traditions optional."
  },
  {
    "theme": "Prepare the evening",
    "practice": "sleep",
    "lesson": 0,
    "why": "Yesterday you chose a morning cue. Create an evening cue by preparing your space before you are ready to rest."
  },
  {
    "theme": "Rehearse tomorrow",
    "practice": "manifest",
    "lesson": 1,
    "why": "Picture yourself following the two cues you selected. Include the place, the time and the first action."
  },
  {
    "theme": "Connect arms and feet",
    "practice": "movement",
    "lesson": 0,
    "why": "Revisit the alternating steps from Day 20. Add an arm reach at a pace you can control, with a side step if preferred."
  },
  {
    "theme": "Step back deliberately",
    "practice": "movement",
    "lesson": 6,
    "why": "Use the wide stance from Day 10 in a different direction. Try a short backward step near support, then return."
  },
  {
    "theme": "Revisit stillness",
    "practice": "yoga",
    "lesson": 7,
    "why": "After two movement days, choose a supported resting pose. Compare effort and ease without needing to change anything."
  },
  {
    "theme": "Choose your anchor",
    "practice": "meditation",
    "lesson": 1,
    "why": "Compare the touch of air at your nose with movement at your abdomen. Choose the easier place to return to this week."
  },
  {
    "theme": "Practise returning",
    "practice": "meditation",
    "lesson": 4,
    "why": "Bring yesterday’s attention into the next activity. Notice one thing in the room before you stand up."
  },
  {
    "theme": "Plan a busy day",
    "practice": "manifest",
    "lesson": 2,
    "why": "Choose a version of practice that fits a crowded day. Write the smallest action that still feels useful."
  },
  {
    "theme": "Try your short version",
    "practice": "morning",
    "lesson": 3,
    "why": "Use yesterday’s plan. Follow one short sequence of sounds, touch and breath and notice which cue you remember."
  },
  {
    "theme": "Recognize what helped",
    "practice": "gratitude",
    "lesson": 3,
    "why": "Identify one everyday support that made the past six weeks possible. Decide how to keep it close."
  },
  {
    "theme": "Choose what continues",
    "practice": "nidra",
    "lesson": 1,
    "why": "Before the final day, form one sentence about the practice you want to carry forward. Repeat it silently while resting."
  },
  {
    "theme": "Close the circle",
    "practice": "morning",
    "lesson": 6,
    "why": "Return to the same natural breath you noticed on Day 1. Name what feels familiar now and choose a time for your next practice."
  }
];

/** Days whose movement break is an optional circuit exercise instead. */
export const MOVEMENT_CHOICES: Readonly<Record<number, { lesson: number; why: string }>> = {
  "6": {
    "lesson": 10,
    "why": "Try a slow march after finding steady feet on Day 4. Compare how each side supports you."
  },
  "12": {
    "lesson": 2,
    "why": "Repeat the sit-back from Day 9 so you can choose how far to bend without rushing."
  },
  "16": {
    "lesson": 0,
    "why": "Practise combining arms and feet slowly. Try just one side step if you prefer."
  },
  "18": {
    "lesson": 8,
    "why": "Observe how the shoulders and hips line up before learning a press. The demonstration alone is enough."
  },
  "24": {
    "lesson": 4,
    "why": "Learn the press after the support work on Day 18. Start with the wall variation or only watch."
  },
  "26": {
    "lesson": 6,
    "why": "Revisit the bent knee from Day 10 and notice it in a backward step."
  },
  "29": {
    "lesson": 8,
    "why": "Return to a familiar supported position before adding an alternating leg movement."
  },
  "32": {
    "lesson": 12,
    "why": "After the supported position on Day 29, see what changes when one knee moves. Watching is fine."
  },
  "35": {
    "lesson": 10,
    "why": "Return to an easy march after the floor exercises. Explore a slower tempo."
  },
  "38": {
    "lesson": 14,
    "why": "Watch how a squat and a plank can be linked. Try only the sit-back if the transition is unfamiliar."
  },
  "44": {
    "lesson": 4,
    "why": "Recall the wall press from Day 24. Choose it or a brief standing pause for a busy day."
  },
  "47": {
    "lesson": 2,
    "why": "Repeat a movement you already know. Pick the version that fits your next week."
  }
};
