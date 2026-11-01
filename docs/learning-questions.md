# Five short learning questions

Ask the questions before showing the guidance below.

1. **What goes into Pip's network, and what comes out?**
2. **What changes when you press Train?**
3. **If you replay a path without training, does Pip's network learn more? Why?**
4. **Pip did well on the examples you showed it. Why try a new path?**
5. **The beacon changes but the obstacles stay the same. Should that tell you whether jumping is safe? What could you compare?**

## Teacher guidance

1. The inputs are numbers measuring barrier height, gap width, overhead clearance and beacon brightness. The outputs are model scores for Jump, Duck and Continue; an action is selected from them.
2. Training uses examples and their labels to calculate error and update weights and biases. Simply collecting an example does not update the model.
3. No. Replay performs inference using a frozen snapshot. Parameters change only during explicit training.
4. Familiar success does not prove the network will handle different geometry. Keep an independent fresh course out of training and practice.
5. Beacon decoration does not change the physical obstacle. Compare scores for the same geometry with different beacon values. A difference would show sensitivity, not by itself prove why the model learned it.

Accept clear everyday language. A pupil need not say “bias”, “cross-entropy” or “inference” to show the core understanding. Record partial answers and misconceptions separately; do not assign a learning-gain claim without an appropriate study.
