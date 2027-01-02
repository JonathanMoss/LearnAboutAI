import type { ModuleDefinition } from '../../types/curriculum.js';

export const SIMULATION_MODULES: ModuleDefinition[] = [
  {
    id: 'm3',
    order: 3,
    shortTitle: 'Maze Mouse RL',
    title: 'Reinforcement Learning: The Maze Mouse',
    subtitle:
      'Train an AI mouse from scratch to solve complex mazes using rewards, penalties, and Q-Learning.',
    track: 'core',
    prerequisites: ['m2'],
    estimatedMinutes: 14,
    lastReviewed: '2026-12-15',
    badgeName: 'Maze Master',
    badgeIcon: 'Compass',
    accent: '#10b981',
    labType: 'maze-mouse',
    labTitle: 'AI Maze Mouse Lab (Q-Learning)',
    labGoal:
      'Draw walls, cheese, and traps—then train the mouse, tune exploration (epsilon), and inspect its live Q-value heatmap.',
    sections: [
      {
        id: 'm3-s1',
        title: 'Agents, States, Actions & Rewards',
        tagline: 'Learning entirely through trial, error, and feedback from the world.',
        body: {
          explorer:
            'Nobody hands our AI mouse a map of the maze! It starts out completely clueless, bumping into walls and wandering around.\n\nEvery move follows a simple loop: the mouse (the Agent) checks which square it is standing on (its State), picks a direction—Up, Down, Left, or Right (an Action)—and gets feedback from the maze (the Environment): +100 points for finding the cheese, -50 for a mousetrap, and -1 for each step so it tries to be fast!',
          standard:
            "In Reinforcement Learning (RL), there is no answer key telling the AI the right move at every moment. Instead, an Agent interacts with an Environment over discrete time steps: observe State (s) -> choose Action (a) -> receive Reward (r) and enter Next State (s').\n\nReward shaping matters enormously: giving a tiny negative step penalty (-1) encourages the mouse to discover the shortest route to the cheese rather than wandering in safe circles forever.",
          pro: 'RL formalizes sequential decision-making as a Markov Decision Process (MDP): tuple (S, A, P, R, gamma). The agent seeks an optimal policy pi*(a|s) maximizing expected cumulative discounted return G_t = sum(gamma^k * R_{t+k+1}).\n\nDesigning reward functions requires care: poorly shaped rewards invite "reward hacking," where agents exploit unintended loopholes rather than solving the human\'s true goal.',
        },
        keyTakeaway: {
          explorer:
            'In Reinforcement Learning, an agent tries actions in a world and learns from rewards (cheese!) and penalties (traps!).',
          standard:
            'RL agents learn a policy purely from interaction loops: State -> Action -> Reward -> Next State.',
          pro: 'RL optimizes sequential policies over MDPs to maximize long-term cumulative discounted reward, not just immediate feedback.',
        },
        realWorldExample:
          'AlphaGo, robotics arms learning to grasp objects, and RLHF (teaching ChatGPT/Gemini to give helpful, polite answers) all rely on Reinforcement Learning.',
      },
      {
        id: 'm3-s2',
        title: 'The Q-Table: Building a Mental Map',
        tagline: 'How the mouse remembers which direction is best from every single tile.',
        body: {
          explorer:
            'How does the mouse remember what worked? It keeps a giant cheat sheet called a Q-Table! For every square in the maze, it writes down four scores: how good is going Up, Down, Left, or Right from here?\n\nThe magic trick: the first time the mouse finds the cheese, the square right next to the cheese gets a big score. On the next run, the square BEFORE that one sees its neighbor has a high score—so goodness ripples backward from the cheese all the way to the starting line!',
          standard:
            'Q-Learning stores a Quality value Q(s, a) estimating the total future reward of taking action a from state s. After every step, the Bellman update nudges the estimate closer to reality:\n\nNew Q = Old Q + alpha * (Reward + gamma * max(Next Q) - Old Q).\n\nThe Discount Factor (gamma, e.g. 0.95) tells the mouse how much it cares about future rewards versus immediate ones—allowing cheese rewards to propagate backward through long corridors.',
          pro: "Tabular Q-Learning is an off-policy Temporal-Difference (TD) control algorithm. The TD error delta = [r + gamma * max_{a'} Q(s', a') - Q(s, a)] bootstraps from current value estimates without waiting for an episode to finish.\n\nWhen state spaces grow too huge for tables (like raw video frames or chess), Deep Q-Networks (DQN) and Policy Gradient methods (PPO) replace the Q-table with a neural network.",
        },
        keyTakeaway: {
          explorer:
            "A Q-Table scores every move on every tile, rippling the cheese's reward backward like dominos to form a path!",
          standard:
            'Q-Learning updates state-action values using the reward plus discounted best future value, propagating goal knowledge backward.',
          pro: "TD bootstrapping updates Q(s,a) toward r + gamma * max Q(s',a'), propagating optimal value estimates across the state graph.",
        },
        realWorldExample:
          'Warehouse robots routing around dynamic shelves use value maps and RL planners closely related to Q-value grids.',
        callout: {
          label: 'Toggle the Heatmap!',
          text: 'Turn on "Show Q-Heatmap & Arrows" in the Maze Mouse Lab below to literally watch the green value trail grow backward from the cheese!',
          tone: 'aha',
        },
      },
      {
        id: 'm3-s3',
        title: 'Exploration vs. Exploitation (Epsilon)',
        tagline:
          'Should you eat at your favorite pizza place, or try the new restaurant down the street?',
        body: {
          explorer:
            'Imagine the mouse accidentally finds a tiny breadcrumb early on, or a super long winding path to the cheese. If it ALWAYS repeats what already worked (Exploitation), it might never discover a much faster shortcut!\n\nSo we give the mouse an Exploration dial called Epsilon. Early on, Epsilon is high (the mouse explores randomly like a curious puppy). As it learns the maze, Epsilon shrinks so it mostly uses its best path (Exploitation).',
          standard:
            'One of the deepest dilemmas in AI and everyday life is Exploration vs. Exploitation. Pure exploitation traps the agent in the first mediocre path it finds; pure exploration keeps it wandering randomly forever.\n\nAn epsilon-greedy strategy solves this: with probability epsilon, pick a random move to explore; otherwise pick the highest-Q move. Decaying epsilon over episodes transitions smoothly from broad discovery to crisp optimal navigation.',
          pro: 'Epsilon-greedy decay balances state-space coverage with asymptotic optimality. In non-stationary environments (like editing maze walls mid-training!), maintaining a small floor epsilon (e.g., 0.05) or resetting exploration lets the agent adapt to changed topology.\n\nMore advanced algorithms replace uniform random exploration with Upper Confidence Bounds (UCB), entropy bonuses (PPO/SAC), or curiosity-driven intrinsic rewards.',
        },
        keyTakeaway: {
          explorer:
            'Exploration tries new paths to find shortcuts; Exploitation uses the best path already known.',
          standard:
            'Epsilon-greedy balances random exploration early on with greedy exploitation once strong paths are discovered.',
          pro: 'Effective RL requires decaying exploration schedules—or entropy regularization—to escape local optima while converging on high-return policies.',
        },
        realWorldExample:
          'Recommendation engines show you mostly genres you love (exploitation) mixed with occasional fresh surprises (exploration) to discover new favorites.',
      },
      {
        id: 'm3-s4',
        title: 'Live Experiment: Edit the Maze Mid-Training!',
        tagline: 'Watch how RL adapts when the rules of the world suddenly change.',
        body: {
          explorer:
            'Once your AI mouse masters the maze in the lab below, try clicking a tile on its favorite shortcut to drop a wall right in its way!\n\nWatch what happens: at first, the mouse walks straight toward its old path because its Q-Table remembers it fondly. Then, after bumping and getting negative step points, it lowers those old scores and discovers a brand-new detour around your wall!',
          standard:
            'Real-world environments rarely stay frozen forever. After training the mouse to solve the "Complex Lab" preset in under 30 steps, place a wall or trap across its optimal route.\n\nObserve how the reward chart spikes temporarily while the agent unlearns stale Q-values and reroutes—showing both the adaptability and the sample-efficiency limits of model-free RL.',
          pro: 'Perturbing the maze post-convergence demonstrates distribution shift in online RL. Notice that with epsilon=0, a mouse can get trapped oscillating in stale Q-values, whereas non-zero exploration plus negative step rewards forces value re-estimation and policy recovery.',
        },
        keyTakeaway: {
          explorer:
            'When the maze changes, the mouse updates its Q-Table from new mistakes and discovers a fresh route!',
          standard:
            'Non-zero exploration and ongoing Q-updates allow an RL agent to recover when its environment changes.',
          pro: 'Handling non-stationary environments requires ongoing exploration and value re-estimation to overwrite stale policy estimates.',
        },
        realWorldExample:
          'Self-driving planners and data-center cooling controllers must continually adapt when construction zones or weather patterns shift.',
      },
    ],
    quiz: [
      {
        id: 'm3-q1',
        sectionId: 'm3-s1',
        prompt:
          'Why do we give the AI maze mouse a small penalty (like -1) for every step it takes?',
        options: [
          'To encourage it to find the shortest, fastest path to the cheese instead of wandering forever',
          'Because Q-Tables cannot store positive numbers',
          'To make the maze walls disappear',
          'To punish it for moving right',
        ],
        correctIndex: 0,
        explanation:
          'A small per-step cost makes shorter routes earn higher total reward than meandering paths.',
        retryVariant: {
          prompt:
            'In Reinforcement Learning, what are the four core ingredients of each interaction step?',
          options: [
            'HTML, CSS, JavaScript, and SQL',
            'State, Action, Reward, and Next State',
            'Token, Embedding, Prompt, and Temperature',
            'VRAM, CPU, Fan, and Power',
          ],
          correctIndex: 1,
          explanation:
            'Every RL step observes the current State, takes an Action, receives a Reward, and transitions to the Next State.',
        },
      },
      {
        id: 'm3-q2',
        sectionId: 'm3-s2',
        prompt:
          'How does the mouse learn which move to make at the very start of a long maze, far away from the cheese?',
        options: [
          'It guesses randomly forever',
          'It cheats by reading the maze file directly',
          'Through repeated episodes, high Q-values ripple backward tile-by-tile from the cheese toward the start',
          'It always moves straight down first',
        ],
        correctIndex: 2,
        explanation:
          'Q-Learning updates each tile using the best Q-value of its next tile, propagating reward knowledge backward from the goal.',
        retryVariant: {
          prompt: 'What does the Discount Factor (gamma) control in Q-Learning?',
          options: [
            'How fast the canvas animation plays',
            'The price of the GPU',
            'How many walls you can draw',
            'How much the agent values future rewards compared to immediate rewards',
          ],
          correctIndex: 3,
          explanation:
            'Gamma close to 1 makes the agent far-sighted (valuing future cheese), while gamma near 0 makes it short-sighted.',
        },
      },
      {
        id: 'm3-q3',
        sectionId: 'm3-s3',
        prompt: 'What happens if Epsilon (exploration) is set to 0% from the very first episode?',
        options: [
          'The mouse stops exploring alternative routes and can get stuck repeating bad or suboptimal paths',
          'The mouse learns twice as fast',
          'Traps turn into cheese',
          'The mouse immediately finds the shortest possible route',
        ],
        correctIndex: 0,
        explanation:
          'Without exploration, an agent never tries new actions to discover better shortcuts or avoid local traps.',
        retryVariant: {
          prompt: 'What is the best balance of Exploration vs. Exploitation during training?',
          options: [
            'Only exploit on odd episodes and freeze on even episodes',
            'Explore heavily at first to map the maze, then gradually reduce exploration to exploit the best route',
            'Never explore at all',
            'Stay 100% random forever',
          ],
          correctIndex: 1,
          explanation:
            'Decaying epsilon allows wide early discovery followed by crisp, reliable execution of the learned path.',
        },
      },
      {
        id: 'm3-q4',
        sectionId: 'm3-s2',
        prompt:
          "Why can't we use a simple Q-Table for super complex environments like raw video games or robotics?",
        options: [
          'Because video games have no actions',
          'Because Q-Tables do not work with rewards',
          'Because there are trillions of possible states—far too many rows for a table—so neural networks (Deep RL) approximate Q-values instead',
          'Because tables only support 4 episodes',
        ],
        correctIndex: 2,
        explanation:
          'Tabular Q-Learning explodes in memory when state spaces are huge or continuous, which is why Deep RL pairs RL with neural networks.',
        retryVariant: {
          prompt: 'What does an arrow on a tile in the Q-Heatmap show?',
          options: [
            'The wind direction in the room',
            'Where a wall is about to spawn',
            "The mouse's favorite color",
            'The direction with the highest learned Q-value (expected future reward) from that tile',
          ],
          correctIndex: 3,
          explanation:
            "Each tile's arrow visualizes the greedy policy: the action with the highest Q-value at that state.",
        },
      },
      {
        id: 'm3-q5',
        sectionId: 'm3-s4',
        prompt:
          "If you place a new wall blocking the mouse's learned shortcut, how does it eventually recover?",
        options: [
          'Repeated bumps and step penalties lower the stale Q-values, and exploration discovers a new open route',
          'It jumps over the wall automatically',
          'It deletes the cheese',
          'It permanently crashes and can never move again',
        ],
        correctIndex: 0,
        explanation:
          'Ongoing TD updates overwrite outdated high Q-values, and non-zero exploration helps the agent discover the detour.',
        retryVariant: {
          prompt:
            'Why is keeping a small minimum exploration rate useful even after an agent has learned a good path?',
          options: [
            'It is never useful',
            'So the agent can adapt if the environment changes or a better shortcut opens up',
            'To make the agent hit traps on purpose',
            'To reduce screen resolution',
          ],
          correctIndex: 1,
          explanation:
            'A small exploration floor prevents agents from getting permanently locked into stale behavior when the world shifts.',
        },
      },
    ],
  },
  {
    id: 'm4',
    order: 4,
    shortTitle: 'Walking Bots',
    title: 'Neuroevolution & Natural Selection: Walking Bots',
    subtitle:
      'Evolve a population of neural-network walking bots across generations using fitness, selection, and mutation.',
    track: 'core',
    prerequisites: ['m2'],
    estimatedMinutes: 14,
    lastReviewed: '2026-12-15',
    badgeName: 'Evolutionary Engineer',
    badgeIcon: 'Dna',
    accent: '#f59e0b',
    labType: 'walking-bots',
    labTitle: 'Walking Bots Neuroevolution Lab',
    labGoal:
      'Watch 24 neural-net stick walkers start by flopping over, then evolve coordinated strides over generations!',
    sections: [
      {
        id: 'm4-s1',
        title: 'Evolution Meets Neural Networks',
        tagline: 'Learning to walk without a single gradient or human instruction.',
        body: {
          explorer:
            'In Module 2, a neural network learned by comparing its guess to an exact right answer. But what is the "exact right answer" for how much to bend your left knee at millisecond 420 while walking?\n\nNature solved this over millions of years with Evolution! Instead of teaching ONE robot with calculus, we spawn a whole crowd of 24 bots with random neural-net brains, let them all try to walk, keep the farthest walkers, and make slightly mutated copies of them for the next generation!',
          standard:
            'Neuroevolution combines Artificial Neural Networks with Genetic Algorithms inspired by Darwinian natural selection. Every walking bot carries a "genome"—a list of all the weights and biases inside its tiny neural network controller.\n\nAt every physics tick, the bot\'s brain reads sensor inputs (body height, tilt angle, joint angles, ground contact, rhythmic clock pulse) and outputs motor torques for its hips and knees.',
          pro: 'Gradient-free Evolutionary Strategies (ES) and Genetic Algorithms (GAs) optimize neural network weights directly against black-box, non-differentiable physics simulators.\n\nWhile less sample-efficient than gradient methods when exact derivatives exist, neuroevolution parallelizes effortlessly across populations, handles sparse delayed rewards well, and explores diverse locomotion gaits simultaneously.',
        },
        keyTakeaway: {
          explorer:
            'Neuroevolution gives a crowd of bots neural-net brains and evolves the best walkers generation after generation!',
          standard:
            "Each bot's neural network weights act as its DNA—evolving locomotion directly from a physics fitness score without backpropagation.",
          pro: 'Neuroevolution treats network parameters as genomes optimized via population-level selection and variation over non-differentiable environments.',
        },
        realWorldExample:
          "Simulated creatures evolving hilarious hopping, galloping, and bipedal strides (like OpenAI's hide-and-seek and Karl Sims' virtual creatures) showcase emergent behavior from simple fitness goals.",
      },
      {
        id: 'm4-s2',
        title: 'Fitness Functions: You Get What You Measure',
        tagline: 'Scoring bots shapes the exact walking style that evolves.',
        body: {
          explorer:
            'At the end of each 8-second round, every bot gets a Fitness Score: how far right did it travel? Wait—what if a super tall bot just falls forward flat on its face to score 2 meters?\n\nIf you ONLY reward distance, evolution loves clever "cheats" like face-planting! Adding a bonus for staying upright and moving smoothly rewards true walking instead of flopping.',
          standard:
            'The Fitness Function defines what "success" means for selection. In our Walking Bots Lab, fitness rewards forward horizontal distance plus a stability bonus for keeping the torso upright above the ground.\n\nJust like reward shaping in RL, evolutionary algorithms are famously literal: if your fitness function has a loophole, evolution WILL find and exploit it—a phenomenon researchers call specification gaming.',
          pro: 'Objective design is crucial in evolutionary optimization. Naive distance-only objectives often stall in local optima (e.g., launching forward and collapsing). Shaping fitness with upright posture continuity and energy efficiency encourages cyclic, sustainable gaits—though overly complex multi-term fitnesses can also over-constrain discovery.',
        },
        keyTakeaway: {
          explorer:
            'The Fitness Score tells evolution what wins—be careful, because bots will happily exploit any shortcut!',
          standard:
            'Fitness functions steer evolution; rewarding both distance and upright stability prevents "fall-forward" shortcuts.',
          pro: 'Evolution ruthlessly optimizes the exact fitness metric provided, making specification alignment critical to avoid degenerate local optima.',
        },
        realWorldExample:
          'In a famous NASA experiment, an evolutionary algorithm designed an odd bent-paperclip radio antenna that outperformed human designs—and actually flew into space on ST5!',
        callout: {
          label: 'Fun Fact: Specification Gaming',
          text: 'In one research test, simulated creatures rewarded for "highest center of mass" evolved into giant towers that simply fell over forward to get extra reach instead of walking!',
          tone: 'aha',
        },
      },
      {
        id: 'm4-s3',
        title: 'Selection, Elitism, Crossover & Mutation',
        tagline: 'The four simple ingredients that turn random twitching into smooth strides.',
        body: {
          explorer:
            "When Generation 1 finishes, how do we build Generation 2? Four simple steps:\n1. Elitism: Copy the top 2 champion bots unchanged so we never lose our best walker!\n2. Selection: Pick strong parents from the top performers.\n3. Crossover: Mix half of Parent A's brain weights with half of Parent B's.\n4. Mutation: Sprinkle tiny random tweaks onto the kids' weights so brand-new moves can be discovered!",
          standard:
            'Each generation advances through four genetic operators:\n• Elitism preserves the highest-fitness brains untouched so peak performance never regresses.\n• Selection favors higher-fitness parents to pass on their weights.\n• Crossover recombines weights from two successful parents.\n• Mutation perturbs random weights—the engine of innovation! Too little mutation stalls diversity; too much destroys hard-won coordination.',
          pro: 'Genetic search balances exploitation (elitism + tournament/truncation selection) against exploration (crossover + Gaussian weight mutation). High mutation sigma acts like an oversized learning rate, breaking delicate motor synergies; adaptive or moderate mutation rates maintain phenotypic diversity across generations.',
        },
        keyTakeaway: {
          explorer:
            'Elitism keeps the champions, Crossover blends parents, and Mutation adds small tweaks to discover better strides.',
          standard:
            'Elitism prevents losing progress while selection, crossover, and balanced mutation steadily improve the population.',
          pro: 'Elitism guarantees monotonic best-fitness retention while selection pressure and Gaussian mutation balance convergence with exploration.',
        },
        realWorldExample:
          'Automated chip layout, aerodynamic wing shaping, and neural architecture search all borrow evolutionary selection and mutation.',
      },
      {
        id: 'm4-s4',
        title: 'Watch Emergent Gaits & Live Brain Firing',
        tagline: 'How simple rhythmic neural signals produce surprising walking styles.',
        body: {
          explorer:
            'Run the Walking Bots Lab below and hit "Fast-Forward +5 Gens" a couple of times! Watch Generation 1 flop hilariously—then by Generation 10–25, bots begin kicking rhythmically, hopping, or striding steadily down the track.\n\nPeek at the mini Brain Viewer on the right: it shows the champion bot\'s real-time neural network firing its hips and knees as it walks!',
          standard:
            'In the lab below, each bot has a 2D articulated body (torso + two multi-joint legs) driven by a compact feedforward neural network (6 sensor inputs -> 6 hidden neurons -> 4 joint motors).\n\nExperiment with the Mutation Rate slider and Gravity preset (Earth vs. Moon!). Notice how different runs evolve completely different gaits—some stride, some gallop, some scoot—because evolution finds many valid solutions to the same physics.',
          pro: 'Because locomotion is driven by a Central Pattern Generator (oscillator phase input) combined with proprioceptive feedback (torso angle, height, limb angles), even a 6->6->4 network (~70 parameters) exhibits rich closed-loop limit-cycle stability.\n\nInspect the best-vs-average generation fitness chart to observe punctuated equilibrium: long plateaus suddenly broken when a beneficial mutation unlocks a new gait.',
        },
        keyTakeaway: {
          explorer:
            'Simple rules + many generations produce creative, unexpected walking styles nobody explicitly programmed!',
          standard:
            'Even a tiny neural network can learn coordinated closed-loop walking when evolved against real physics.',
          pro: 'Population-based search discovers diverse local-optimum gaits and often progresses in punctuated leaps as new motor synergies emerge.',
        },
        realWorldExample:
          'Modern humanoid robots train in GPU physics simulators running thousands of parallel robot bodies simultaneously before transferring those policies to real metal hardware.',
      },
    ],
    quiz: [
      {
        id: 'm4-q1',
        sectionId: 'm4-s1',
        prompt: 'In Neuroevolution, what acts as a walking bot\'s "DNA" or genome?',
        options: [
          'A manually written script of left-right-left commands',
          'The color of its stick-figure legs',
          'The list of numerical weights and biases inside its neural network brain',
          'The frame rate of your browser',
        ],
        correctIndex: 2,
        explanation:
          "Every bot's genome is its set of neural network weights and biases, which get inherited, mixed, and mutated across generations.",
        retryVariant: {
          prompt: 'How does Neuroevolution differ from standard Backpropagation training?',
          options: [
            'Neuroevolution does not use neural networks at all',
            'Neuroevolution only works on text',
            'Backpropagation requires 100 generations of bots',
            'Neuroevolution evolves populations of neural networks using fitness scores rather than computing exact error gradients',
          ],
          correctIndex: 3,
          explanation:
            'Neuroevolution is gradient-free: it evaluates whole populations in an environment and selects top performers.',
        },
      },
      {
        id: 'm4-q2',
        sectionId: 'm4-s2',
        prompt:
          "If a fitness function ONLY rewards how far forward a bot's head moves in 2 seconds, what shortcut might evolution discover?",
        options: [
          'Simply falling forward flat on its face to score instant horizontal reach',
          'Walking backward',
          'Solving a maze',
          'Running a marathon gracefully',
        ],
        correctIndex: 0,
        explanation:
          'Evolution ruthlessly optimizes the exact fitness score given—even degenerate shortcuts like flopping forward unless upright stability is rewarded too.',
        retryVariant: {
          prompt: 'What is "specification gaming" in AI and evolution?',
          options: [
            'Designing video game graphics',
            'When an AI exploits an unintended loophole in its reward or fitness score instead of doing what humans really intended',
            'Running a simulation at 60 FPS',
            'Testing hardware specs for local models',
          ],
          correctIndex: 1,
          explanation:
            'Specification gaming occurs when an optimizer finds a clever hack that maximizes the written score without fulfilling the true goal.',
        },
      },
      {
        id: 'm4-q3',
        sectionId: 'm4-s3',
        prompt:
          'Why is "Elitism" (keeping the top 1–2 champion bots unchanged into the next generation) helpful?',
        options: [
          'It turns off gravity for champion bots',
          'It guarantees every bot walks identically',
          'It ensures the population never accidentally loses its best walking solution due to unlucky mutations',
          'It eliminates the need for mutation altogether',
        ],
        correctIndex: 2,
        explanation:
          'Elitism preserves top performers untouched so best-so-far performance never regresses while their offspring keep experimenting.',
        retryVariant: {
          prompt:
            'What happens if you crank the Mutation Rate all the way up to an extreme value (e.g., 80%)?',
          options: [
            'All bots become exact clones',
            'Fitness instantly reaches infinity',
            'Bots learn 10x faster with zero mistakes',
            'Carefully evolved motor coordination gets scrambled every generation, turning evolution back into noisy random search',
          ],
          correctIndex: 3,
          explanation:
            'Excessive mutation destroys good weight combinations faster than selection can preserve them.',
        },
      },
      {
        id: 'm4-q4',
        sectionId: 'm4-s3',
        prompt: 'What happens if the Mutation Rate is set to 0% and every bot starts identical?',
        options: [
          'No new variations are introduced, so evolution stalls and stops discovering improvements',
          'Elitism creates random weights anyway',
          'Gravity automatically pushes them forward',
          'Bots rapidly invent new running styles',
        ],
        correctIndex: 0,
        explanation:
          'Mutation is the source of genetic novelty—without variation, selection has nothing new to improve upon.',
        retryVariant: {
          prompt: 'What role does Crossover play when creating the next generation of bots?',
          options: [
            'Converting neural networks into SQL tables',
            'Combining weight genes from two successful parent bots to form offspring',
            "Deleting the slowest bot's browser tab",
            'Reversing the direction of the track',
          ],
          correctIndex: 1,
          explanation:
            'Crossover mixes parameters from two high-performing parents, potentially uniting useful traits from both.',
        },
      },
      {
        id: 'm4-q5',
        sectionId: 'm4-s4',
        prompt:
          'Why do two separate evolution runs often produce totally different walking styles (e.g., hopping vs. striding)?',
        options: [
          'Because neural networks cannot repeat movements',
          'Because physics changes randomly between runs',
          'Because random starting populations and mutations can settle on different effective solutions (local optima) to the same locomotion problem',
          'Because only one bot is simulated per run',
        ],
        correctIndex: 2,
        explanation:
          'There are many valid gaits that move forward; random initialization and mutations guide different runs into different creative locomotion strategies.',
        retryVariant: {
          prompt:
            "What inputs does each walking bot's neural network read at every physics step to decide motor movements?",
          options: [
            "The user's keyboard typing speed",
            'The weather outside',
            "Other bots' quiz scores",
            'Its body sensors (such as height, tilt, joint angles, ground contact, and rhythmic phase clock)',
          ],
          correctIndex: 3,
          explanation:
            'Closed-loop motor control feeds live body sensors and rhythmic timing into the neural network to compute hip and knee torques.',
        },
      },
    ],
  },
];
