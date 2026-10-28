// The calibration snapshot the running_on_hardware chapter and RealRunLab read.
//
// A trimmed copy of backend/content/devices/snapshot.json (fetched_at
// 2026-09-19T06:00:00Z): for each device, its medians, the chains bestChain picks
// for one, two and three qubits, and only those qubits and the couplers between
// them. The full file is 110 kB and lives outside the frontend's build root, so
// it is not imported; readoutMitigation.test.js recomputes every entry here from
// the full file and fails when the two disagree, so a new snapshot means
// rebuilding this file from it (bestChain for one, two and three qubits).
//
// The snapshot is saved calibration in realistic ranges for development, not a
// live reading (its own note says so), and the chapter and the lab say so too.

export const SNAPSHOT_FETCHED_AT = "2026-09-19T06:00:00Z"

const RAW = [
  {
    "name": "ibm_brisbane",
    "family": "Eagle",
    "revision": "r3",
    "qubits": 127,
    "calibration_at": "2026-09-19T04:12:00Z",
    "summary": {
      "t1": 206.2,
      "t2": 138.3,
      "sx": 0.000356,
      "readout": 0.014,
      "twoQubit": 0.00789,
      "worstReadout": 0.1198
    },
    "chains": {
      "1": [
        36
      ],
      "2": [
        19,
        20
      ],
      "3": [
        19,
        20,
        21
      ]
    },
    "qubits_used": {
      "19": {
        "t1_us": 132.6,
        "t2_us": 226.6,
        "readout_error": 0.0067,
        "sx_error": 0.000419,
        "frequency_ghz": 5.0066
      },
      "20": {
        "t1_us": 185.2,
        "t2_us": 156,
        "readout_error": 0.0141,
        "sx_error": 0.000461,
        "frequency_ghz": 4.8773
      },
      "21": {
        "t1_us": 134.5,
        "t2_us": 98.9,
        "readout_error": 0.0103,
        "sx_error": 0.000663,
        "frequency_ghz": 4.6621
      },
      "36": {
        "t1_us": 138.9,
        "t2_us": 93.3,
        "readout_error": 0.0031,
        "sx_error": 0.000269,
        "frequency_ghz": 5.0758
      }
    },
    "couplers": [
      {
        "pair": [
          19,
          20
        ],
        "gate": "ecr",
        "error": 0.00205
      },
      {
        "pair": [
          20,
          21
        ],
        "gate": "ecr",
        "error": 0.00685
      }
    ]
  },
  {
    "name": "ibm_torino",
    "family": "Heron",
    "revision": "r1",
    "qubits": 133,
    "calibration_at": "2026-09-19T05:41:00Z",
    "summary": {
      "t1": 206.9,
      "t2": 138.7,
      "sx": 0.000386,
      "readout": 0.0139,
      "twoQubit": 0.00493,
      "worstReadout": 0.1744
    },
    "chains": {
      "1": [
        15
      ],
      "2": [
        130,
        131
      ],
      "3": [
        130,
        131,
        132
      ]
    },
    "qubits_used": {
      "15": {
        "t1_us": 245.4,
        "t2_us": 251.7,
        "readout_error": 0.0029,
        "sx_error": 0.000338,
        "frequency_ghz": 4.7497
      },
      "130": {
        "t1_us": 159.6,
        "t2_us": 163.1,
        "readout_error": 0.0069,
        "sx_error": 0.000403,
        "frequency_ghz": 5.1999
      },
      "131": {
        "t1_us": 142.8,
        "t2_us": 99.7,
        "readout_error": 0.0114,
        "sx_error": 0.000506,
        "frequency_ghz": 4.9327
      },
      "132": {
        "t1_us": 231.8,
        "t2_us": 186.3,
        "readout_error": 0.0099,
        "sx_error": 0.000671,
        "frequency_ghz": 5.1109
      }
    },
    "couplers": [
      {
        "pair": [
          130,
          131
        ],
        "gate": "cz",
        "error": 0.00154
      },
      {
        "pair": [
          131,
          132
        ],
        "gate": "cz",
        "error": 0.00306
      }
    ]
  },
  {
    "name": "ibm_fez",
    "family": "Heron",
    "revision": "r2",
    "qubits": 156,
    "calibration_at": "2026-09-18T23:07:00Z",
    "summary": {
      "t1": 206.55,
      "t2": 134.9,
      "sx": 0.000381,
      "readout": 0.0153,
      "twoQubit": 0.005225,
      "worstReadout": 0.1569
    },
    "chains": {
      "1": [
        50
      ],
      "2": [
        95,
        96
      ],
      "3": [
        95,
        96,
        97
      ]
    },
    "qubits_used": {
      "50": {
        "t1_us": 266.1,
        "t2_us": 117.3,
        "readout_error": 0.0033,
        "sx_error": 0.000228,
        "frequency_ghz": 5.1684
      },
      "95": {
        "t1_us": 213.9,
        "t2_us": 204,
        "readout_error": 0.0042,
        "sx_error": 0.000588,
        "frequency_ghz": 4.8627
      },
      "96": {
        "t1_us": 244.7,
        "t2_us": 94.3,
        "readout_error": 0.0271,
        "sx_error": 0.000519,
        "frequency_ghz": 4.8108
      },
      "97": {
        "t1_us": 194.4,
        "t2_us": 81.1,
        "readout_error": 0.0071,
        "sx_error": 0.000236,
        "frequency_ghz": 4.6166
      }
    },
    "couplers": [
      {
        "pair": [
          95,
          96
        ],
        "gate": "cz",
        "error": 0.00178
      },
      {
        "pair": [
          96,
          97
        ],
        "gate": "cz",
        "error": 0.00256
      }
    ]
  }
]

/** A device object in the /api/devices shape, with qubit_props sparse (only the chain qubits). */
function asDevice(d) {
  const qubit_props = []
  for (const [p, q] of Object.entries(d.qubits_used)) qubit_props[Number(p)] = q
  return { ...d, qubit_props }
}

export const SNAPSHOT_DEVICES = RAW.map(asDevice)

export const snapshotDevice = (name) => SNAPSHOT_DEVICES.find((d) => d.name === name)
