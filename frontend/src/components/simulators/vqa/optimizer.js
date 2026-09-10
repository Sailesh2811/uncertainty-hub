import { computeCost } from './costFunction';

/**
 * Perform a single step of gradient descent, using a small finite
 * difference h to approximate the gradient of each parameter.
 *
 * computeCost runs on the local statevector engine, so every evaluation
 * below is synchronous; the async wrapper stays only so this function's
 * signature does not have to change if the cost source ever does.
 */
export async function optimizerStep(params, numQubits, depth, hamiltonianType, learningRate) {
  const h = Math.PI / 100; // Small shift

  // 1. Evaluate baseline cost
  const baseCost = await computeCost(params, numQubits, depth, hamiltonianType);

  // 2. Evaluate shifted costs to find gradient for each parameter
  const gradients = params.map((theta, i) => {
    const shiftedParams = [...params];
    shiftedParams[i] += h;
    const shiftedCost = computeCost(shiftedParams, numQubits, depth, hamiltonianType);
    return (shiftedCost - baseCost) / h;
  });

  // 3. Apply gradient descent step: θ_new = θ_old - lr * gradient
  const newParams = params.map((theta, i) => theta - (learningRate * gradients[i]));

  return {
    baseCost,
    newParams,
    gradients
  };
}
