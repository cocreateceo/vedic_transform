// "Show me how" demonstrations: the steps each practice can demonstrate,
// keyed by our ?practice= token. Ported from the 2026-12 practice
// walkthrough prototype (data.js catalogue and journey.js reasons). The
// `art` value picks the scene scene.ts draws for the step.
//
// Demonstrations are watch-only. Nothing here reads or writes progress.

export type DemoKind = "timed" | "write" | "count" | "circuit" | "list" | "window" | "quiz";

export interface DemoStep {
  name: string;
  /** Scene hint from the prototype: pose, move, breath, beads, clock, lotus… */
  art: string;
  /** Written cue. Yoga cues start with the Sanskrit name: "Tadasana · …". */
  cue: string;
  /** Writing prompt, or "/"-separated quiz answers for the dosha quiz. */
  prompt?: string;
  /** Step-specific "Why this practice" (yoga and movement). */
  why?: string;
  /** The easier option line (yoga and movement). */
  easier?: string;
}

export interface DemoLesson {
  /** Our ?practice= token. */
  token: string;
  /** The prototype's practice id, which the scene logic keys on. */
  protoId: string;
  name: string;
  kind: DemoKind;
  /** Practice-level "Why this practice". */
  why: string;
  steps: DemoStep[];
}

export const DEMO_LESSONS: DemoLesson[] = [
  {
    token: "meditation",
    protoId: "meditation",
    name: "Meditation",
    kind: "timed",
    why: "Returning to one sensation gives you a way to begin again whenever your mind wanders.",
    steps: [
      { name: "Arrive", art: "lotus", cue: "Sit comfortably and let your hands rest. Soften your gaze or close your eyes." },
      { name: "Breath anchor", art: "waves", cue: "Feel the air move at the tip of your nose. Let each breath find its own rhythm." },
      { name: "Body awareness", art: "lotus", cue: "Feel where you meet the chair or cushion. Rest your attention on one sensation at a time." },
      { name: "Open awareness", art: "stars", cue: "Notice the sounds, sensations and thoughts that pass through. Let each one come and go." },
      { name: "Return", art: "sun", cue: "Feel the ground beneath you. Slowly open your eyes and notice the light around you." },
    ],
  },
  {
    token: "breathing",
    protoId: "breathing",
    name: "Breathing",
    kind: "timed",
    why: "The moving breath shows where an inhale ends and an exhale begins. Use the pace only while comfortable.",
    steps: [
      { name: "Settle in", art: "lotus", cue: "Find a comfortable seat. Rest your hands and breathe naturally." },
      { name: "Follow the breath", art: "breath", cue: "Let the guide show the pace. Return to natural breathing whenever you like." },
      { name: "Release", art: "waves", cue: "Let go of the count. Take a moment to notice your natural breath." },
    ],
  },
  {
    token: "yoga",
    protoId: "yoga",
    name: "Yoga Flow",
    kind: "timed",
    why: "A familiar starting position lets you notice balance, support and effort as the shape changes.",
    steps: [
      { name: "Mountain Pose", art: "pose", cue: "Tadasana · Stand with both feet grounded and let your arms rest beside you.", why: "Mountain teaches you to feel both feet at once. Use it as a starting point and a place to return between standing poses.", easier: "Try it seated with both feet on the floor." },
      { name: "Forward Fold", art: "pose", cue: "Uttanasana · Soften your knees and fold forward from your hips as far as feels comfortable.", why: "The fold lets you explore how the hips hinge while the knees stay soft. A short range is enough to learn the movement.", easier: "Use a small forward tilt with hands on thighs." },
      { name: "Downward Dog", art: "pose", cue: "Adho Mukha Svanasana · From hands and knees, lift your hips up and back. Keep your knees soft.", why: "Downward Dog introduces contact through hands and feet together. Notice the change in support as the hips move back.", easier: "Stay on hands and knees if that suits you." },
      { name: "Cobra", art: "pose", cue: "Bhujangasana · Lower onto your stomach. Place your hands beside your chest and lift your chest gently.", why: "Cobra lets you explore lifting the chest from the floor while the legs rest. A small lift keeps the movement easy to observe.", easier: "Keep the lift small. Allow the elbows to stay bent." },
      { name: "Warrior II", art: "pose", cue: "Virabhadrasana II · Come to standing. Step wide, turn your right foot out, bend your right knee and open your arms.", why: "Warrior II brings steady feet, a bent front knee and a level reach together. Revisit it to compare the two sides.", easier: "Shorten the stance and keep the bend small." },
      { name: "Tree Pose", art: "pose", cue: "Vrikshasana · Stand near a support. Balance on your left leg with your right toes on the floor or foot against your calf.", why: "Tree lets you practise shifting weight onto one foot. A wall or grounded toes let you explore balance with support.", easier: "Use a wall and keep raised toes on the floor." },
      { name: "Child’s Pose", art: "pose", cue: "Balasana · Come to kneeling, ease your hips toward your heels and rest your arms forward.", why: "Child’s Pose gives you a place to pause between movements. Notice where the floor supports you.", easier: "Choose a supported seat if kneeling is uncomfortable." },
      { name: "Corpse Pose", art: "pose", cue: "Savasana · Rest on your back with arms and legs supported. Let your breathing return to its natural rhythm.", why: "Corpse Pose marks the end of the sequence. Rest long enough to notice the difference between effort and stillness.", easier: "Keep your knees bent or supported throughout." },
    ],
  },
  {
    token: "sleep",
    protoId: "sleep",
    name: "Sleep Ritual",
    kind: "timed",
    why: "Repeating a quiet evening cue marks the end of activity and gives you time to settle.",
    steps: [
      { name: "Prepare", art: "moon", cue: "Dim the lights, set the phone aside when ready and arrange your bedding." },
      { name: "Breathe", art: "breath", cue: "Let each breath soften. Follow your own pace whenever you like." },
      { name: "Release body", art: "waves", cue: "Soften your jaw and shoulders. Feel the weight of your arms and legs." },
      { name: "Drift", art: "stars", cue: "Imagine a quiet night sky. Allow thoughts to come and go." },
      { name: "Rest", art: "moon", cue: "Let the room be quiet. Nothing needs your attention right now." },
      { name: "Seal", art: "lotus", cue: "When you are ready, put away the screen and settle into rest." },
    ],
  },
  {
    token: "gratitude-practice",
    protoId: "gratitude",
    name: "Gratitude",
    kind: "write",
    why: "A concrete detail makes it easier to remember what mattered to you today.",
    steps: [
      { name: "Arrive", art: "lotus", cue: "Pause and notice something you appreciate, however small." },
      { name: "A person", art: "heart", cue: "Picture someone whose kindness stayed with you.", prompt: "Who made a difference today?" },
      { name: "A moment", art: "sun", cue: "Bring a small, good moment back to mind.", prompt: "What detail would you like to keep?" },
      { name: "An everyday support", art: "lotus", cue: "Think of something that quietly supports your life.", prompt: "What do you often take for granted?" },
      { name: "Close with thanks", art: "heart", cue: "Let one of those moments linger before moving on." },
    ],
  },
  {
    token: "sandhya",
    protoId: "sandhya",
    name: "Sandhya",
    kind: "count",
    why: "A time of day can serve as a reminder to pause for a familiar prayer or silence.",
    steps: [
      { name: "Choose a quiet seat", art: "sun", cue: "Settle into a comfortable position. Recall the Gayatri mantra or a prayer you already know." },
      { name: "Center", art: "waves", cue: "Let the sounds around you settle. Bring your attention to the next repetition." },
      { name: "Recite", art: "beads", cue: "Recite at your own pace. Tap once for each repetition." },
      { name: "Sit in silence", art: "lotus", cue: "Let the final sound fade. Notice the stillness." },
      { name: "Close", art: "sun", cue: "Offer a quiet word of thanks before returning to your day." },
    ],
  },
  {
    token: "mantra",
    protoId: "mantra",
    name: "Mantra",
    kind: "count",
    why: "Pairing a phrase with a bead gives your attention a clear place to return to.",
    steps: [
      { name: "Set your intention", art: "lotus", cue: "Settle into your seat and choose whether to repeat aloud or silently." },
      { name: "Repeat your mantra", art: "beads", cue: "Repeat your chosen phrase. Tap once after each repetition." },
      { name: "Listen", art: "waves", cue: "Rest in the quiet that follows the last repetition." },
    ],
  },
  {
    token: "healing",
    protoId: "healing",
    name: "Healing",
    kind: "timed",
    why: "An unhurried check-in gives you room to notice how you feel and respond kindly.",
    steps: [
      { name: "Check in", art: "heart", cue: "Notice what you are feeling. Let it be here without needing to explain it." },
      { name: "Find support", art: "moon", cue: "Choose a position that feels restful. Notice where your body is supported." },
      { name: "Notice", art: "waves", cue: "Acknowledge what is here, without asking it to change." },
      { name: "Offer kindness", art: "heart", cue: "Say quietly, “May I meet this moment with patience.”" },
      { name: "Return", art: "sun", cue: "Look around the room. Take your time before moving." },
    ],
  },
  {
    token: "brahman",
    protoId: "brahman",
    name: "Brahman Connection",
    kind: "timed",
    why: "Listening near and far offers a way to explore awareness beyond a single thought.",
    steps: [
      { name: "Listen closely", art: "waves", cue: "Rest your attention on one nearby sound." },
      { name: "Widen attention", art: "stars", cue: "Include the distant sounds and the space between them." },
      { name: "Rest in awareness", art: "lotus", cue: "Notice the awareness in which those sounds appear." },
      { name: "Come back", art: "sun", cue: "Bring your attention to your hands and the room around you." },
    ],
  },
  {
    token: "movement",
    protoId: "movement",
    name: "Movement",
    kind: "circuit",
    why: "A short movement break lets you practise coordination. Use a comfortable variation or choose a rest day.",
    steps: [
      { name: "Jumping Jacks", art: "move", cue: "Step or jump your feet apart as your arms rise. Bring them together again.", why: "Jumping jacks combine an arm reach with an outward step. Practise the pattern slowly, then choose a comfortable pace.", easier: "Step one foot out at a time instead of jumping." },
      { name: "Bodyweight Squats", art: "move", cue: "Sit your hips back as if reaching for a chair. Stand up slowly.", why: "A squat rehearses sitting down and standing up. Use a steady chair as a reference for where your hips travel.", easier: "Use a small bend or sit into a sturdy chair." },
      { name: "Push-ups", art: "move", cue: "Lower and lift as one line. Use a wall or your knees for an easier variation.", why: "A push-up coordinates a press with a steady trunk. The wall version lets you learn the movement with less load.", easier: "Try the movement standing against a wall." },
      { name: "Lunges", art: "move", cue: "Step back with one foot and soften both knees. Return to standing and alternate.", why: "A reverse lunge lets you practise stepping back, shifting weight and returning to balance on each side.", easier: "Keep a hand near a support and shorten the step." },
      { name: "Plank", art: "move", cue: "Support yourself on hands or forearms. Lower your knees whenever you need to rest.", why: "A plank gives you time to notice how shoulders, hips and legs line up before adding movement.", easier: "Rest on your knees when you need to." },
      { name: "High Knees", art: "move", cue: "March in place with alternating knees. Choose a pace that feels steady.", why: "A slow march practises transferring weight from foot to foot while the opposite arm comes forward.", easier: "March slowly with a low knee lift." },
      { name: "Mountain Climbers", art: "move", cue: "From a supported plank, draw one knee forward at a time. Move slowly.", why: "Mountain climbers add an alternating knee motion to the plank. Practise keeping your hands steady while one leg moves.", easier: "Use a steady raised support and move slowly." },
      { name: "Burpees", art: "move", cue: "Bend your knees, set your hands down, step back, step forward and stand. Skip the jump.", why: "A step-back burpee links a bend, a supported position and a return to standing. It is an optional combination of familiar movements.", easier: "Try just a small squat and stand. Leave out the jump." },
    ],
  },
  {
    token: "nidra",
    protoId: "nidra",
    name: "Yoga Nidra",
    kind: "timed",
    why: "Moving attention through the body lets you explore sensation while resting.",
    steps: [
      { name: "Prepare", art: "moon", cue: "Lie down comfortably. Support your head and knees as needed." },
      { name: "Sankalpa", art: "stars", cue: "Choose a short intention and repeat it silently." },
      { name: "Body scan", art: "lotus", cue: "Notice the sensations in each part of the body." },
      { name: "Breath", art: "waves", cue: "Feel the natural movement of your abdomen with each breath." },
      { name: "Integration", art: "heart", cue: "Notice the whole body at once, then return to your intention." },
      { name: "Return", art: "sun", cue: "Move your fingers and toes gently. Open your eyes when you are ready." },
    ],
  },
  {
    token: "manasic",
    protoId: "puja",
    name: "Manasic Puja",
    kind: "timed",
    why: "A sequence of imagined offerings gives devotion a concrete shape, even without objects.",
    steps: [
      { name: "Invocation", art: "stars", cue: "Avahana · Picture a welcoming space and invite the divine in a form meaningful to you." },
      { name: "Seat", art: "lotus", cue: "Asana · Imagine offering a place of honor." },
      { name: "Water", art: "drop", cue: "Padya · Picture a vessel of clear water offered with care." },
      { name: "Flowers", art: "lotus", cue: "Pushpa · Imagine placing a fragrant flower before the divine." },
      { name: "Incense", art: "waves", cue: "Dhupa · Follow a curl of incense as it rises in your imagination." },
      { name: "Light", art: "flame", cue: "Dipa · Hold the image of a softly glowing lamp." },
      { name: "Food", art: "heart", cue: "Naivedya · Picture an offering of fruit or a favorite food." },
      { name: "Reverence", art: "lotus", cue: "Pranama · Close the offering with a quiet bow of gratitude." },
    ],
  },
  {
    token: "manifestation",
    protoId: "manifest",
    name: "Manifestation",
    kind: "write",
    why: "A specific intention links a value you care about to an action you can take.",
    steps: [
      { name: "Name an intention", art: "stars", cue: "Choose something that is meaningful to you.", prompt: "What do you want to bring into your day?" },
      { name: "Visualize", art: "sun", cue: "Picture one ordinary moment in which you act on this intention." },
      { name: "Take one step", art: "lotus", cue: "Choose one action small enough to do today.", prompt: "What will you do first?" },
      { name: "Seal", art: "heart", cue: "Repeat your intention quietly and let it rest." },
    ],
  },
  {
    token: "thought-reset",
    protoId: "reset",
    name: "Thought Reset",
    kind: "write",
    why: "Writing a thought down makes room to examine the words and choose a response.",
    steps: [
      { name: "Capture", art: "waves", cue: "Write the thought just as it comes to you.", prompt: "What is on your mind?" },
      { name: "Identify", art: "stars", cue: "Notice the feeling connected to this thought.", prompt: "What feeling do you notice?" },
      { name: "Observe", art: "lotus", cue: "Try saying “I am noticing the thought that…” and let the rest follow." },
      { name: "Reframe", art: "sun", cue: "Look for another honest perspective.", prompt: "What would you say to a friend?" },
      { name: "Act", art: "heart", cue: "Choose one thing within your control.", prompt: "What is one small action you can take?" },
      { name: "Seal", art: "lotus", cue: "Let the words settle. Bring your attention back to the room." },
    ],
  },
  {
    token: "dinacharya",
    protoId: "dinacharya",
    name: "Ayurvedic Morning",
    kind: "list",
    why: "Use the list to remember familiar morning habits. Skip anything unfamiliar or unsuitable.",
    steps: [
      { name: "Wake before sunrise", art: "sun", cue: "Notice the morning light. Rise at the time that works for you." },
      { name: "Warm water", art: "drop", cue: "Take a few sips of water if you wish." },
      { name: "Tongue care", art: "waves", cue: "Follow your usual oral hygiene routine." },
      { name: "Oil pulling", art: "lotus", cue: "Optional traditional step. Mark it only if already part of your routine." },
      { name: "Wash your face", art: "drop", cue: "Take a moment to freshen up." },
      { name: "Nasya", art: "lotus", cue: "Optional traditional practice. Follow your own practitioner’s guidance or skip this step." },
      { name: "Abhyanga", art: "heart", cue: "Allow a few moments for your usual self-massage or simply sit quietly." },
    ],
  },
  {
    token: "fasting",
    protoId: "fasting",
    name: "Fasting Window",
    kind: "window",
    why: "This optional log helps compare times you already recorded. It is never assigned as a daily exercise.",
    steps: [
      { name: "Record a window", art: "waves", cue: "Use local dates and times for the beginning and end of a past window." },
      { name: "Review the interval", art: "moon", cue: "Check the recorded times before adding the window to your journal." },
    ],
  },
  {
    token: "dosha",
    protoId: "dosha",
    name: "Dosha Quiz",
    kind: "quiz",
    why: "This optional reflection explores preferences. It is not a diagnosis or a daily task.",
    steps: [
      { name: "A free morning", art: "sun", cue: "What sounds most inviting?", prompt: "An unplanned outing/A project with a goal/A familiar routine" },
      { name: "A place to rest", art: "moon", cue: "Where would you settle in?", prompt: "A breezy veranda/A cool, quiet room/A cozy corner" },
      { name: "Creative work", art: "stars", cue: "Which part comes naturally?", prompt: "Finding new ideas/Refining details/Building steadily" },
      { name: "Learning", art: "lotus", cue: "What helps you learn?", prompt: "Exploring lots of examples/Understanding the logic/Repeating a familiar process" },
      { name: "A busy afternoon", art: "waves", cue: "What would you choose for a break?", prompt: "A change of scene/Quiet time alone/Time with a friend" },
      { name: "Movement", art: "body", cue: "Which pace appeals today?", prompt: "Light and varied/Focused and brisk/Slow and steady" },
      { name: "A group project", art: "heart", cue: "What role do you enjoy?", prompt: "Imagining possibilities/Choosing a direction/Supporting the group" },
      { name: "Closing the day", art: "moon", cue: "Which evening feels right?", prompt: "A new story/Planning tomorrow/A familiar ritual" },
    ],
  },
  {
    token: "morning-routine",
    protoId: "morning",
    name: "5 AM Morning Routine",
    kind: "timed",
    why: "A familiar cue after waking gives your practice a repeatable starting point. Adjust 5 AM to your own schedule.",
    steps: [
      { name: "Wake up", art: "clock", cue: "Let the first light in. Sit up when you’re ready and say, “I welcome this new day.”" },
      { name: "Hydrate", art: "drop", cue: "If you have water nearby, take a few unhurried sips. Notice the sensation of each sip." },
      { name: "Breathing", art: "breath", cue: "Let the demonstration guide your breath. Choose a pace that feels easy." },
      { name: "Awareness", art: "lotus", cue: "Rest your attention on the sounds around you." },
      { name: "Gratitude", art: "heart", cue: "Think of someone who helped you, one good moment and something you have today." },
      { name: "Manifestation", art: "stars", cue: "Picture yourself taking one small action that matters to you today." },
      { name: "Seal", art: "sun", cue: "Bring your hands together or rest them in your lap. Carry your intention into the day." },
    ],
  },
];

export function demoLesson(token: string | null | undefined): DemoLesson | undefined {
  if (!token) return undefined;
  return DEMO_LESSONS.find((l) => l.token === token);
}

/** The "Why this practice" text for a step. */
export function demoWhy(lesson: DemoLesson, step: number): string {
  return lesson.steps[step]?.why ?? lesson.why;
}
