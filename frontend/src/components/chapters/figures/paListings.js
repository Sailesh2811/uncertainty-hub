/**
 * The programs PythonAlgorithmsChapter.jsx shows, with what each one prints.
 *
 * Every `output` here was produced by running the `code` in the Compiler's
 * sandboxed worker (backend/app/services/executor_worker.py), not typed by
 * hand, so the page never shows a result Python would not give. Change a
 * program and run it again before changing its output.
 */

export const LISTINGS = {
  values: {
    title: 'values.py',
    code: `z = 3 + 4j
print(type(z))
print(z.real, z.imag)
print(abs(z))

import cmath
print(round(cmath.phase(z), 4))

amp = (1 + 1j) / 2
print(abs(amp) ** 2)
print(round(abs(amp) ** 2, 10))`,
    output: `<class 'complex'>
3.0 4.0
5.0
0.9273
0.5000000000000001
0.5`,
  },
  containers: {
    title: 'containers.py',
    code: `counts = {'00': 512, '01': 6, '10': 3, '11': 503}
shots = sum(counts.values())
print(shots)
print(counts['11'] / shots)
print('01' in counts)

basis = ['00', '01', '10', '11']   # a list: ordered, can change
pair = (0, 1)                      # a tuple: ordered, fixed
seen = {'00', '11', '00'}          # a set: no repeats
print(len(basis), pair[1], seen == {'00', '11'})`,
    output: `1024
0.4912109375
True
4 1 True`,
  },
  functions: {
    title: 'functions.py',
    code: `def probabilities(counts):
    total = sum(counts.values())
    return {k: v / total for k, v in counts.items()}

counts = {'00': 512, '01': 6, '10': 3, '11': 503}
p = probabilities(counts)
print(p['00'])
print(round(p['11'], 4))

agree = [k for k in counts if k[0] == k[1]]
print(agree)
print(sum(p[k] for k in agree))`,
    output: `0.5
0.4912
['00', '11']
0.9912109375`,
  },
  cost: {
    title: 'cost.py',
    code: `for n in [16, 1024, 1_000_000]:
    worst_linear = n
    worst_binary = n.bit_length()
    print(n, worst_linear, worst_binary, n * n)`,
    output: `16 16 5 256
1024 1024 11 1048576
1000000 1000000 20 1000000000000`,
  },
  search: {
    title: 'search.py',
    code: `def linear_search(items, target):
    for i, x in enumerate(items):
        if x == target:
            return i, i + 1        # index, probes
    return -1, len(items)

def binary_search(items, target):
    lo, hi, probes = 0, len(items) - 1, 0
    while lo <= hi:
        mid = (lo + hi) // 2
        probes += 1
        if items[mid] == target:
            return mid, probes
        if items[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1, probes

items = list(range(0, 100, 3))
print(len(items))
print(linear_search(items, 57))
print(binary_search(items, 57))
print(binary_search(items, 58))`,
    output: `34
(19, 20)
(19, 5)
(-1, 5)`,
  },
  sort: {
    title: 'sorting.py',
    code: `def insertion_sort(a):
    a, comparisons = list(a), 0
    for i in range(1, len(a)):
        key, j = a[i], i - 1
        while j >= 0:
            comparisons += 1
            if a[j] <= key:
                break
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = key
    return a, comparisons

def merge_sort(a):
    if len(a) <= 1:
        return list(a), 0
    mid = len(a) // 2
    left, cl = merge_sort(a[:mid])
    right, cr = merge_sort(a[mid:])
    out, i, j, comparisons = [], 0, 0, cl + cr
    while i < len(left) and j < len(right):
        comparisons += 1
        if left[i] <= right[j]:
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    return out + left[i:] + right[j:], comparisons

data = [5, 2, 8, 1, 7, 3, 6, 4]
print(insertion_sort(data))
print(merge_sort(data))
print(insertion_sort(range(8, 0, -1))[1], merge_sort(list(range(8, 0, -1)))[1])`,
    output: `([1, 2, 3, 4, 5, 6, 7, 8], 19)
([1, 2, 3, 4, 5, 6, 7, 8], 17)
28 12`,
  },
  sorted: {
    title: 'sorted.py',
    code: `counts = {'00': 512, '01': 6, '10': 3, '11': 503}
print(sorted(counts))
print(sorted(counts, key=counts.get, reverse=True))
print(sorted(counts.items(), key=lambda kv: kv[1], reverse=True)[:2])`,
    output: `['00', '01', '10', '11']
['00', '11', '01', '10']
[('00', 512), ('11', 503)]`,
  },
  numpy: {
    title: 'arrays.py',
    code: `import numpy as np

H = np.array([[1, 1], [1, -1]]) / np.sqrt(2)
ket0 = np.array([1, 0])
print(H @ ket0)
print(np.allclose(H @ H, np.eye(2)))

x = np.arange(1, 6)
print(x ** 2)
print(sum(v * v for v in range(1, 6)), np.sum(x ** 2))`,
    output: `[0.70710678 0.70710678]
True
[ 1  4  9 16 25]
55 55`,
  },
  statevector: {
    title: 'bell.py',
    code: `import numpy as np

H = np.array([[1, 1], [1, -1]]) / np.sqrt(2)
I = np.eye(2)
CNOT = np.array([[1, 0, 0, 0],
                 [0, 1, 0, 0],
                 [0, 0, 0, 1],
                 [0, 0, 1, 0]])

psi = np.zeros(4)
psi[0] = 1                     # |00>
psi = np.kron(H, I) @ psi      # H on the left qubit
psi = CNOT @ psi               # control left, target right
print(np.round(psi, 4))

probs = np.abs(psi) ** 2
print(np.round(probs, 3))

rng = np.random.default_rng(7)
shots = rng.choice(['00', '01', '10', '11'], size=1000, p=probs)
labels, n = np.unique(shots, return_counts=True)
print(dict(zip(labels.tolist(), n.tolist())))`,
    output: `[0.7071 0.     0.     0.7071]
[0.5 0.  0.  0.5]
{'00': 502, '11': 498}`,
  },
}
