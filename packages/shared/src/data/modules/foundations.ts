import type { ModuleDefinition } from '../../types/curriculum.js';

export const FOUNDATION_MODULES: ModuleDefinition[] = [
  {
    id: 'm1',
    order: 1,
    shortTitle: 'AI & ML Basics',
    title: 'What is AI & Machine Learning?',
    subtitle:
      'How computers shift from following rigid human rules to learning patterns directly from examples.',
    track: 'core',
    prerequisites: [],
    estimatedMinutes: 10,
    lastReviewed: '2026-12-15',
    badgeName: 'Pattern Seeker',
    badgeIcon: 'Sparkles',
    accent: '#6366f1',
    labType: 'classifier',
    labTitle: 'Pattern Classifier Sandbox',
    labGoal:
      'Place blue and amber points on the canvas, train a live model, and compare simple boundaries vs. overfitting.',
    sections: [
      {
        id: 'm1-s1',
        title: 'Rules vs. Learning from Examples',
        tagline: 'Why hand-coded instructions break down on messy real-world problems.',
        body: {
          explorer:
            'Normal computer programs work like a strict cooking recipe: "IF the button is clicked, THEN play a sound." A human had to write every single rule.\n\nMachine Learning flips that upside down! Instead of writing thousands of rules to describe what a golden retriever looks like, you show the computer thousands of dog photos and let it discover the visual clues on its own.',
          standard:
            'Traditional software relies on explicit rules written by programmers. That works brilliantly for calculators and payroll, where the rules are exact, but fails for fuzzy tasks like recognizing handwriting, translating speech, or spotting spam.\n\nMachine Learning (ML) is a branch of Artificial Intelligence where a system improves its predictions by finding statistical patterns in data rather than executing hard-coded if/else trees.',
          pro: 'In classical programming, engineers supply (Rules + Data) -> Answers. Supervised machine learning inverts the pipeline: we supply (Data + Answers) -> Learned Parameters (a model function f_theta(x) approximating the underlying mapping).\n\nArtificial Intelligence is the broad umbrella; Machine Learning is the data-driven subset; Deep Learning and Foundation Models are specialized neural architectures within ML.',
        },
        keyTakeaway: {
          explorer:
            'Traditional code follows human-written rules; Machine Learning discovers its own rules by studying examples.',
          standard:
            'Machine Learning learns statistical patterns from examples instead of relying on manually programmed if/else rules.',
          pro: 'ML replaces explicit rule authoring with parameter optimization over data, learning an approximate mapping from inputs to outputs.',
        },
        realWorldExample:
          'Your email spam filter is not a list of 10 million blocked phrases—it learned patterns across billions of real spam and safe emails.',
        callout: {
          label: 'Mental Model',
          text: 'AI is the broad goal (smart behavior). Machine Learning is the engine (learning from data). Deep Learning is a turbocharger (multi-layer neural networks).',
          tone: 'aha',
        },
      },
      {
        id: 'm1-s2',
        title: 'Features, Labels & Learning Styles',
        tagline: 'Supervised, unsupervised, and reinforcement learning—the three big families.',
        body: {
          explorer:
            'Every example we give an AI has clues called features (like a fruit\'s color and weight) and sometimes an answer tag called a label (like "Apple" or "Orange").\n\nThere are three main ways AI learns: Supervised (learning with answer keys, like flashcards), Unsupervised (grouping similar things with no answer key), and Reinforcement Learning (learning by trial-and-error with points and rewards, like a video game!).',
          standard:
            'Machine learning algorithms examine measurable clues called features (pixel brightness, house square footage, word frequency). Depending on how feedback is provided, ML falls into three primary paradigms:\n\n1. Supervised Learning: Trained on labeled input-output pairs (e.g., medical scans labeled healthy vs. abnormal).\n2. Unsupervised Learning: Discovers hidden structure or clusters in unlabeled data (e.g., grouping customer habits).\n3. Reinforcement Learning: An agent takes actions in an environment and learns from rewards and penalties.',
          pro: 'Input representations (features x) strongly govern model performance. Classical ML relies heavily on manual feature engineering, whereas deep learning learns hierarchical feature representations end-to-end.\n\nAcross paradigms: Supervised minimizes explicit prediction loss against ground-truth labels y; Unsupervised models data distributions p(x) or latent clusters; Self-supervised (used by LLMs) creates labels automatically from the data itself (like predicting masked or next tokens); Reinforcement Learning maximizes expected cumulative discounted reward.',
        },
        keyTakeaway: {
          explorer:
            'Supervised uses flashcards with answers, Unsupervised finds groups on its own, and Reinforcement learns from rewards.',
          standard:
            'Features are the input clues; Supervised learns from labeled answers, Unsupervised discovers structure, and Reinforcement learns via rewards.',
          pro: 'Learning paradigms differ by supervision signal: labeled targets (supervised), intrinsic data structure (unsupervised/self-supervised), or delayed reward trajectories (RL).',
        },
        realWorldExample:
          'Netflix grouping viewers with similar watch tastes uses unsupervised patterns; predicting whether a credit-card charge is fraud uses supervised learning.',
        bullets: [
          'Supervised Learning: Spam detection, house price prediction, medical image triage',
          'Unsupervised Learning: Customer segments, anomaly detection, topic clustering',
          'Reinforcement Learning: Game-playing bots, robotics, maze navigation (Module 3!)',
        ],
      },
      {
        id: 'm1-s3',
        title: 'Training, Testing & Generalization',
        tagline: 'Why memorizing the practice test does not mean you understand the subject.',
        body: {
          explorer:
            'Imagine studying for a math quiz by memorizing only the exact 10 questions on the practice sheet. You would get 100% on the practice sheet, but if the real test changes the numbers, you would get stuck!\n\nIn AI, that is called overfitting. Good AI learns the big idea (generalization) so it still gets answers right on brand-new examples it has never seen before.',
          standard:
            'To know if a model truly learned—rather than memorized—we split our dataset into a Training Set (used to tune the model) and a held-out Test Set (kept secret until evaluation).\n\nIf a model scores 99% on training data but 60% on new test data, it is overfitting: drawing an overly wiggly boundary around random noise instead of capturing the true signal. Underfitting is the opposite: a model too simple to capture the real pattern at all.',
          pro: 'Generalization is the core objective of statistical learning—minimizing expected error on unseen samples drawn from the target distribution. We typically partition data into train / validation / test splits (ensuring zero data leakage).\n\nThe bias-variance trade-off governs fit quality: high-bias models underfit complex manifolds, while high-variance over-parameterized models memorize training noise unless controlled with more data, regularization, or early stopping.',
        },
        keyTakeaway: {
          explorer:
            'Overfitting means memorizing practice examples instead of learning the real pattern—always test AI on new examples!',
          standard:
            'Always evaluate models on unseen test data to catch overfitting (memorizing noise) and verify true generalization.',
          pro: 'Held-out test evaluation separates true out-of-sample generalization from training memorization (overfitting).',
        },
        realWorldExample:
          'A photo classifier trained only on sunny pictures of wolves in snow accidentally learned "snow = wolf" instead of learning what a wolf looks like!',
        callout: {
          label: 'Watch Out for Data Bias',
          text: 'A model is only as fair and accurate as the examples it learns from. Missing groups or skewed training data produce skewed AI predictions.',
          tone: 'warning',
        },
      },
      {
        id: 'm1-s4',
        title: 'Try It: Decision Boundaries in Action',
        tagline: 'See how different models carve up the same points in the interactive sandbox.',
        body: {
          explorer:
            'In the lab below, each dot is an example with two clues: how far right it is (X) and how high it is (Y). Click to drop blue and orange dots on the board!\n\nTry switching between a "Straight Line" model and a "K-Nearest Neighbors (K=1)" model. Notice how K=1 wraps tiny islands around single stray dots—that is overfitting right before your eyes!',
          standard:
            'A classifier draws a decision boundary separating categories in feature space. A linear classifier draws one clean straight line—great when classes are linearly separable, resistant to single outliers, but unable to bend around curves.\n\nA K-Nearest Neighbors (KNN) model classifies every spot by voting among the K closest dots. Watch how K=1 creates jagged overfitting pockets around noisy points, while K=5 smooths them into a cleaner boundary.',
          pro: 'Comparing a linear perceptron (trained via gradient descent on binary cross-entropy) against non-parametric K-Nearest Neighbors highlights the bias-variance spectrum directly.\n\nInspect how adding a single mislabeled outlier shifts the K=1 Voronoi regions dramatically while leaving a regularized linear boundary or higher-K neighborhood largely stable.',
        },
        keyTakeaway: {
          explorer:
            'Simple boundaries ignore stray noisy dots; overly twisty boundaries chase every single dot and overfit.',
          standard:
            'Model complexity controls the boundary shape: too simple underfits curved patterns; too flexible overfits noise.',
          pro: 'Decision-boundary geometry directly visualizes model capacity and the bias-variance trade-off.',
        },
        realWorldExample:
          'Banks balance model simplicity and accuracy so a single unusual transaction does not distort fraud boundaries for everyone else.',
      },
    ],
    quiz: [
      {
        id: 'm1-q1',
        sectionId: 'm1-s1',
        prompt: 'What is the main difference between traditional programming and Machine Learning?',
        options: [
          'Traditional programming cannot do math accurately',
          'Traditional programming only runs in the cloud, while Machine Learning only runs offline',
          'Traditional programming uses explicit human-written rules, while Machine Learning learns patterns from example data',
          'Machine Learning never needs computers with CPUs or memory',
        ],
        correctIndex: 2,
        explanation:
          'Traditional software executes hand-written rules, whereas Machine Learning infers statistical patterns directly from examples.',
        retryVariant: {
          prompt:
            'Why is Machine Learning preferred over hand-coded if/else rules for recognizing cats in photos?',
          options: [
            'Because if/else statements cannot inspect numbers',
            'Because Machine Learning always uses zero training data',
            'Because traditional programs cannot open image files',
            'Because photos vary wildly in lighting, angles, and breeds, making it impractical to write exact rules by hand',
          ],
          correctIndex: 3,
          explanation:
            'Real-world visual data is too messy for fixed manual rules, so learning patterns from thousands of examples works far better.',
        },
      },
      {
        id: 'm1-q2',
        sectionId: 'm1-s2',
        prompt:
          'Training a model on 50,000 emails that are already tagged "Spam" or "Not Spam" is an example of:',
        options: [
          'Supervised Learning',
          'Reinforcement Learning',
          'Hardware Quantization',
          'Unsupervised Learning',
        ],
        correctIndex: 0,
        explanation:
          'Because every training email comes with a known answer label ("Spam" or "Not Spam"), this is Supervised Learning.',
        retryVariant: {
          prompt:
            'Which learning style trains an agent through trial-and-error actions that earn rewards or penalties?',
          options: [
            'Manual Rule Scripting',
            'Reinforcement Learning',
            'Supervised Learning',
            'Unsupervised Clustering',
          ],
          correctIndex: 1,
          explanation:
            'Reinforcement Learning learns behavior by taking actions in an environment and optimizing for cumulative rewards.',
        },
      },
      {
        id: 'm1-q3',
        sectionId: 'm1-s3',
        prompt:
          'A model scores 99% on its training examples, but drops to 58% on brand-new test examples. What happened?',
        options: [
          'It became an autonomous agent',
          'Generalization succeeded perfectly',
          'Overfitting — it memorized quirks of the training data instead of the true pattern',
          'The computer ran out of pixels',
        ],
        correctIndex: 2,
        explanation:
          'High training accuracy paired with poor unseen test accuracy is the classic signature of overfitting.',
        retryVariant: {
          prompt:
            'Why do AI engineers hold back a separate Test Set that the model never sees during training?',
          options: [
            'Because models can only read half a file',
            'To make training run slower on purpose',
            'To save hard drive space',
            'To measure whether the model truly generalizes to new, unseen examples',
          ],
          correctIndex: 3,
          explanation:
            'Testing on unseen data proves the model learned the underlying pattern rather than memorizing the training answers.',
        },
      },
      {
        id: 'm1-q4',
        sectionId: 'm1-s3',
        prompt:
          'A wildlife classifier trained only on wolves photographed in snow mistakes a husky in snow for a wolf. Why?',
        options: [
          'The training data was biased, so the model latched onto the snow background instead of the animal',
          'Wolves and snow have the same file extension',
          'Neural networks cannot recognize fur',
          'The model needed fewer test photos',
        ],
        correctIndex: 0,
        explanation:
          'Models exploit any shortcut correlated with the label in their training data—biased data causes brittle shortcuts.',
        retryVariant: {
          prompt:
            'What happens when a machine learning model is trained on narrow or skewed examples?',
          options: [
            'It automatically fixes the missing data itself',
            'It inherits those gaps and biases, making unreliable predictions on underrepresented cases',
            'It becomes completely immune to errors',
            'It refuses to finish training',
          ],
          correctIndex: 1,
          explanation:
            'Because ML learns purely from the data it sees, skewed or incomplete training data directly produces skewed predictions.',
        },
      },
      {
        id: 'm1-q5',
        sectionId: 'm1-s4',
        prompt:
          'In the Pattern Classifier Sandbox, why did K=1 Nearest Neighbors create tiny islands around single stray points?',
        options: [
          'Because K=1 averages every point on the entire canvas',
          'Because a straight line cannot bend',
          'Because K=1 trusts the single closest point blindly, making it very sensitive to noisy outliers (overfitting)',
          'Because K=1 ignores all orange dots',
        ],
        correctIndex: 2,
        explanation:
          'With K=1, every single noisy point carves out its own zone, illustrating overfitting compared to smoother boundaries like K=5 or a linear model.',
        retryVariant: {
          prompt:
            'When is a simple straight-line classifier unable to separate two groups of points well (underfitting)?',
          options: [
            'When there are more than 10 dots',
            'When the dots are blue and amber',
            'When you test it on new data',
            'When the two groups form a curved ring or spiral pattern that no single straight line can split',
          ],
          correctIndex: 3,
          explanation:
            'A linear model can only cut space with one flat line, so curved or circular patterns cause it to underfit.',
        },
      },
    ],
  },
  {
    id: 'm2',
    order: 2,
    shortTitle: 'Neural Networks',
    title: 'Neural Networks & Deep Learning',
    subtitle:
      'Inside artificial neurons, weights, layers, and how networks adjust themselves through gradient descent.',
    track: 'core',
    prerequisites: ['m1'],
    estimatedMinutes: 12,
    lastReviewed: '2026-12-15',
    badgeName: 'Network Architect',
    badgeIcon: 'Network',
    accent: '#8b5cf6',
    labType: 'neural-net',
    labTitle: 'Live Neural Network Playground',
    labGoal:
      'Tune weights & biases or click Auto-Train to watch a multi-layer neural network learn the classic XOR problem in real time.',
    sections: [
      {
        id: 'm2-s1',
        title: 'What Is an Artificial Neuron?',
        tagline: 'A tiny decision-maker that weighs clues and decides how strongly to fire.',
        body: {
          explorer:
            'Imagine deciding whether to ride your bike outside. You look at two clues: Is it sunny? (+3 points!) Is it raining? (-5 points!). You add up the score, add your personal mood (called a bias), and if the total is high enough, you shout "YES, let\'s ride!"\n\nAn artificial neuron works the exact same way: it multiplies each input number by an importance weight, adds a bias, and passes the result through an activation switch.',
          standard:
            'Inspired loosely by biological brain cells, an artificial neuron takes numerical inputs, multiplies each input by a learned weight (how much that clue matters), sums them together, adds a bias (a baseline threshold), and applies an activation function.\n\nPositive weights amplify a signal, negative weights suppress it, and weights near zero mean the neuron ignores that input.',
          pro: 'A single artificial neuron computes y = sigma(w · x + b), combining an affine linear transformation (dot product of weight vector w and input vector x, plus scalar bias b) with a non-linear activation function sigma (such as ReLU, sigmoid, or GELU).\n\nWeights and biases are the "parameters" you hear about when people say a model has 7 billion parameters.',
        },
        keyTakeaway: {
          explorer:
            'A neuron multiplies clues by weights, adds a bias, and decides how strongly to fire.',
          standard:
            'Each neuron computes a weighted sum of inputs plus a bias, then passes it through an activation function.',
          pro: 'Parameters are simply the weights and biases inside millions or billions of neurons computing sigma(w·x + b).',
        },
        realWorldExample:
          'When an LLM says it is an "8B model," that means it has 8 billion tiny weight and bias numbers tuned during training.',
      },
      {
        id: 'm2-s2',
        title: 'Why Hidden Layers & Non-Linearity Matter',
        tagline: 'Stacking simple neurons unlocks complex shapes, faces, and language.',
        body: {
          explorer:
            'One neuron can only draw a single straight line. That is not enough to recognize a cat or solve a tricky puzzle like XOR ("either A or B is ON, but NOT both!").\n\nWhen you connect layers of neurons together—Input Layer -> Hidden Layers -> Output Layer—early layers detect simple edges, middle layers combine edges into ears and eyes, and the final layer recognizes a cat! The word "Deep" in Deep Learning simply means stacking many hidden layers.',
          standard:
            'A single layer of neurons can only separate simple straight-line patterns. By placing Hidden Layers between inputs and outputs—and using non-linear activation functions like ReLU or Sigmoid—networks can bend and combine simple boundaries into virtually any complex shape.\n\nWithout non-linear activations, stacking 100 layers would mathematically collapse into one straight line!',
          pro: 'The Universal Approximation Theorem shows that feedforward networks with non-linear activations can approximate arbitrary continuous functions. Crucially, composing linear maps without non-linearity yields another linear map (W2(W1x) = Wx).\n\nDepth enables hierarchical representation learning: early layers extract low-level features (edges, phonemes, syntax) while deeper layers compose abstract semantics.',
        },
        keyTakeaway: {
          explorer:
            'Hidden layers let simple neurons team up to spot complex patterns—"Deep Learning" means many stacked layers.',
          standard:
            'Hidden layers paired with non-linear activation functions allow neural networks to learn curved, hierarchical patterns like XOR, images, and language.',
          pro: 'Non-linear activations prevent stacked matrix multiplications from collapsing into a single linear transform, enabling deep hierarchical representations.',
        },
        realWorldExample:
          'Face unlock on your phone uses early layers to spot tiny light/dark edges, middle layers to find noses and eyes, and final layers to match your unique face geometry.',
        callout: {
          label: 'The Classic XOR Puzzle',
          text: 'Try the lab below! Notice how no single straight line can separate XOR (0,0 & 1,1 vs. 0,1 & 1,0), yet just 2 hidden neurons solve it effortlessly.',
          tone: 'tip',
        },
      },
      {
        id: 'm2-s3',
        title: 'Loss, Gradient Descent & Backpropagation',
        tagline: 'How a network teaches itself by walking downhill on an error landscape.',
        body: {
          explorer:
            "At the very start, a neural network's weights are random—so its guesses are terrible! We measure how wrong it was with a Loss score (like a golf score: lower is better).\n\nThen picture standing blindfolded on a foggy hill trying to reach the lowest valley. You feel which way slopes downhill with your feet and take a small step that way. Repeating tiny downhill steps for every weight is called Gradient Descent—and passing the error report backward through the layers is Backpropagation!",
          standard:
            'Training a neural network is a repeating 4-step loop:\n1. Forward Pass: Feed an input through the layers to get a prediction.\n2. Loss Function: Measure how far the prediction is from the right answer.\n3. Backpropagation: Use calculus (the chain rule) to figure out how much each weight contributed to the error.\n4. Gradient Descent: Nudge every weight slightly in the direction that lowers the loss, controlled by the Learning Rate.',
          pro: 'Training minimizes a differentiable loss L(theta) over mini-batches. Backpropagation computes exact partial derivatives dL/dw for every weight via reverse-mode automatic differentiation in a single backward sweep.\n\nOptimizers (SGD with momentum, AdamW) update parameters along negative gradients scaled by a learning rate schedule. Too high a learning rate overshoots minima and diverges; too low converges slowly or stalls.',
        },
        keyTakeaway: {
          explorer:
            'Backpropagation finds which weights caused the mistake, and Gradient Descent nudges them downhill to lower the error.',
          standard:
            'Networks learn via Forward Pass -> Loss -> Backpropagation (assigning credit for errors) -> Gradient Descent (updating weights).',
          pro: 'Reverse-mode autodiff (backprop) supplies parameter gradients dL/dtheta so gradient-based optimizers iteratively descend the loss surface.',
        },
        realWorldExample:
          'Training a modern frontier language model runs this exact forward -> loss -> backprop -> update loop trillions of times across massive GPU clusters.',
      },
      {
        id: 'm2-s4',
        title: 'Tuning the Learning Rate & Training Dynamics',
        tagline: 'Why step size can make training smooth, sluggish, or wildly unstable.',
        body: {
          explorer:
            'Think of the Learning Rate as the size of your footsteps walking down that foggy hill. Tiny baby steps take forever to reach the bottom. Giant superhero leaps make you jump right over the valley and bounce up the other mountain!\n\nIn the Live Neural Net Playground, adjust the Learning Rate and watch the Loss Curve drop smoothly—or wobble wildly when the rate is too high.',
          standard:
            'Hyperparameters are settings humans pick before training—like how many hidden neurons to use and the Learning Rate. Choosing the right Learning Rate is a balancing act: too small means training crawls; too large causes the loss to oscillate or blow up.\n\nWatch the connections in the lab thicken and change color (indigo for positive weights, coral for negative weights) as training progresses.',
          pro: 'Learning rate is often the single most sensitive hyperparameter in deep learning. Modern pipelines pair AdamW with linear warmup and cosine decay schedules to stabilize early gradients while allowing fine convergence late in training.\n\nIn our interactive playground, watch how random weight initialization and step size affect convergence speed on the non-convex XOR loss landscape.',
        },
        keyTakeaway: {
          explorer:
            'Learning rate controls step size: too tiny is slow, too huge overshoots the answer!',
          standard:
            'A balanced learning rate lets gradient descent converge smoothly without crawling or overshooting the minimum loss.',
          pro: 'Step-size control (learning rate & scheduling) governs convergence stability across non-convex neural loss surfaces.',
        },
        realWorldExample:
          'ML engineers monitor live loss curves just like the one in this lab to spot unstable training runs early before wasting thousands of dollars of GPU time.',
      },
    ],
    quiz: [
      {
        id: 'm2-q1',
        sectionId: 'm2-s1',
        prompt: 'What are the "8 billion parameters" inside an 8B AI model?',
        options: [
          '8 billion learned numerical weights and biases inside its artificial neurons',
          '8 billion gigabytes of hard drive storage',
          '8 billion internet web pages stored verbatim',
          '8 billion separate Python if-statements written by engineers',
        ],
        correctIndex: 0,
        explanation:
          "A model's parameters are the learned numerical weights and biases that control how signals combine inside its neurons.",
        retryVariant: {
          prompt: 'Inside an artificial neuron, what does a negative weight do to an input signal?',
          options: [
            'It deletes the neuron permanently',
            "It suppresses or pushes down the neuron's output when that input is active",
            'It turns the network into an unsupervised algorithm',
            'It doubles the GPU memory speed',
          ],
          correctIndex: 1,
          explanation:
            'Positive weights excite/amplify a neuron, while negative weights inhibit/suppress its activation.',
        },
      },
      {
        id: 'm2-q2',
        sectionId: 'm2-s2',
        prompt:
          'Why do neural networks need non-linear activation functions (like ReLU or Sigmoid) between layers?',
        options: [
          'Only to color-code the diagram',
          'To make the math slower so GPUs stay warm',
          'Without non-linearity, stacking multiple layers collapses into a single straight-line equation unable to learn complex shapes',
          'Because computers cannot multiply positive numbers',
        ],
        correctIndex: 2,
        explanation:
          'Non-linear activations allow stacked layers to bend boundaries and represent complex patterns like XOR, images, and language.',
        retryVariant: {
          prompt: 'What does the word "Deep" in "Deep Learning" actually refer to?',
          options: [
            'Running servers underground',
            'Using only deep blue colors in visual charts',
            'Philosophical intelligence',
            'Stacking many hidden layers of neurons between the input and output',
          ],
          correctIndex: 3,
          explanation:
            'Deep Learning simply means neural networks with multiple stacked hidden layers that learn increasingly abstract features.',
        },
      },
      {
        id: 'm2-q3',
        sectionId: 'm2-s3',
        prompt: 'What is the job of Backpropagation during neural network training?',
        options: [
          'Calculating how much each weight contributed to the prediction error so it can be adjusted',
          'Backing up the model file to a USB drive',
          'Generating new training photos automatically',
          "Encrypting the user's password",
        ],
        correctIndex: 0,
        explanation:
          'Backpropagation sends the error signal backward through the layers to compute gradients for every weight.',
        retryVariant: {
          prompt: 'What is the correct order of steps in one neural network training cycle?',
          options: [
            'Gradient Descent -> Loss -> Forward Pass -> Backpropagation',
            'Forward Pass -> Measure Loss -> Backpropagation -> Gradient Descent Weight Update',
            'Backpropagation -> Delete Weights -> Forward Pass -> Loss',
            'Test Set -> Random Guess -> Stop Training',
          ],
          correctIndex: 1,
          explanation:
            'First the network makes a prediction (Forward Pass), measures error (Loss), computes blame (Backprop), and nudges weights (Gradient Descent).',
        },
      },
      {
        id: 'm2-q4',
        sectionId: 'm2-s3',
        prompt: 'What does a lower Loss value mean during training?',
        options: [
          'The model lost its internet connection',
          'The learning rate is set to zero',
          "The network's predictions are getting closer to the true target answers",
          'The network has forgotten all its weights',
        ],
        correctIndex: 2,
        explanation:
          'Loss measures prediction error—like a golf score, lower loss means more accurate predictions.',
        retryVariant: {
          prompt:
            'In the foggy-hill analogy for Gradient Descent, what represents reaching the bottom of the valley?',
          options: [
            'Running out of battery',
            'Increasing the number of mistakes',
            'Turning off all hidden neurons',
            'Finding weight values that minimize the prediction error (loss)',
          ],
          correctIndex: 3,
          explanation:
            'Walking downhill on the loss landscape means adjusting weights to reach the lowest possible prediction error.',
        },
      },
      {
        id: 'm2-q5',
        sectionId: 'm2-s4',
        prompt: "What usually happens if you set a neural network's Learning Rate far too high?",
        options: [
          'The weight updates overshoot the valley, causing loss to bounce wildly or diverge',
          'It automatically switches to a smaller dataset',
          'Nothing changes because learning rate is ignored',
          'It immediately reaches 100% accuracy in one step',
        ],
        correctIndex: 0,
        explanation:
          'An overly large learning rate makes weight steps too aggressive, overshooting the minimum and destabilizing training.',
        retryVariant: {
          prompt:
            "If a neural network's loss is decreasing cleanly but extremely slowly, what is a likely culprit?",
          options: [
            'Backpropagation is running backward in time',
            'The learning rate is set too small',
            'The monitor brightness is too low',
            'The network already achieved zero loss',
          ],
          correctIndex: 1,
          explanation:
            'A tiny learning rate makes each gradient step very small, causing slow convergence.',
        },
      },
    ],
  },
];
