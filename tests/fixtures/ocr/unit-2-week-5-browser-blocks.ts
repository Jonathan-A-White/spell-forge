// His Unit 2 Week 5 sheet as the recognizer reads it IN THE BROWSER (mw-1ycslbv): the word boxes tesseract.js gave in
// Chromium for the photo Postern brought on 2026-12-08, after the app's own canvas preprocessing (canvasImageOps.normalize,
// upright, no deskew), and for the shadow pass's binarized copy of it. Only what the reader gave is kept (text, confidence,
// boxes in pixels of the 1350x1800 normalized picture), never the photo. The photo is tilted, so the right column stands
// about 30 px higher than the left: the lines below are as the recognizer grouped them, which is not the sheet's order
// ('i' at confidence 13 beside 'U aren't 10. doesn't', a second 'contain' inside the first, '12. front' on its own line).
import type { OcrBlockInfo } from '../../../src/ocr/preprocess.ts';

/** The whole-page read of the normalized picture. */
export const BROWSER_MAIN_BLOCKS: OcrBlockInfo[] = [
  {
    paragraphs: [
      {
        lines: [
          {
            bbox: { x0: 201, y0: 279, x1: 950, y1: 427 },
            words: [
              { text: "UNIT", confidence: 90, bbox: { x0: 201, y0: 283, x1: 547, y1: 427 } },
              { text: "2vi05", confidence: 0, bbox: { x0: 596, y0: 279, x1: 950, y1: 414 } },
              { text: "§", confidence: 0, bbox: { x0: 1011, y0: 307, x1: 1100, y1: 362 } },
              { text: "|", confidence: 50, bbox: { x0: 1240, y0: 306, x1: 1350, y1: 374 } },
            ],
          },
          {
            bbox: { x0: 1016, y0: 364, x1: 1078, y1: 405 },
            words: [
              { text: "+", confidence: 77, bbox: { x0: 1016, y0: 364, x1: 1078, y1: 405 } },
              { text: "FE", confidence: 5, bbox: { x0: 1241, y0: 371, x1: 1350, y1: 423 } },
            ],
          },
          {
            bbox: { x0: 58, y0: 410, x1: 1257, y1: 472 },
            words: [
              { text: ":", confidence: 34, bbox: { x0: 58, y0: 443, x1: 73, y1: 466 } },
              { text: "FL", confidence: 24, bbox: { x0: 1016, y0: 410, x1: 1081, y1: 469 } },
              { text: "Eo", confidence: 7, bbox: { x0: 1242, y0: 422, x1: 1349, y1: 472 } },
            ],
          },
          {
            bbox: { x0: 436, y0: 636, x1: 1350, y1: 719 },
            words: [
              { text: "elling", confidence: 89, bbox: { x0: 436, y0: 642, x1: 559, y1: 664 } },
              { text: "Words", confidence: 96, bbox: { x0: 661, y0: 650, x1: 889, y1: 719 } },
              { text: "=", confidence: 96, bbox: { x0: 1246, y0: 636, x1: 1350, y1: 705 } },
            ],
          },
          {
            bbox: { x0: 346, y0: 667, x1: 1350, y1: 762 },
            words: [
              { text: "Spelling", confidence: 94, bbox: { x0: 346, y0: 667, x1: 623, y1: 753 } },
              { text: "Wor", confidence: 96, bbox: { x0: 718, y0: 670, x1: 799, y1: 724 } },
              { text: "=", confidence: 96, bbox: { x0: 1247, y0: 692, x1: 1350, y1: 762 } },
            ],
          },
          {
            bbox: { x0: 284, y0: 752, x1: 1343, y1: 852 },
            words: [
              { text: "|", confidence: 57, bbox: { x0: 284, y0: 796, x1: 300, y1: 848 } },
              { text: "Tve", confidence: 85, bbox: { x0: 348, y0: 792, x1: 446, y1: 847 } },
              { text: "7.", confidence: 78, bbox: { x0: 679, y0: 772, x1: 720, y1: 823 } },
              { text: "couldn't", confidence: 64, bbox: { x0: 742, y0: 759, x1: 959, y1: 821 } },
              { text: "=", confidence: 96, bbox: { x0: 1248, y0: 752, x1: 1343, y1: 852 } },
            ],
          },
        ],
      },
      {
        lines: [
          {
            bbox: { x0: 279, y0: 860, x1: 1303, y1: 950 },
            words: [
              { text: "2", confidence: 84, bbox: { x0: 279, y0: 899, x1: 325, y1: 950 } },
              { text: "let's", confidence: 89, bbox: { x0: 351, y0: 893, x1: 457, y1: 949 } },
              { text: "8.", confidence: 77, bbox: { x0: 681, y0: 873, x1: 725, y1: 925 } },
              { text: "wouldn't", confidence: 77, bbox: { x0: 746, y0: 862, x1: 986, y1: 923 } },
              { text: "§", confidence: 51, bbox: { x0: 1021, y0: 858, x1: 1046, y1: 952 } },
              { text: "§", confidence: 51, bbox: { x0: 1120, y0: 934, x1: 1122, y1: 948 } },
              { text: "=4", confidence: 35, bbox: { x0: 1250, y0: 860, x1: 1303, y1: 934 } },
            ],
          },
        ],
      },
      {
        lines: [
          {
            bbox: { x0: 0, y0: 963, x1: 1124, y1: 1095 },
            words: [
              { text: ":", confidence: 42, bbox: { x0: 0, y0: 970, x1: 10, y1: 974 } },
              { text: "3", confidence: 68, bbox: { x0: 277, y0: 1002, x1: 324, y1: 1056 } },
              { text: "can't", confidence: 83, bbox: { x0: 370, y0: 993, x1: 505, y1: 1051 } },
              { text: "gd.", confidence: 59, bbox: { x0: 680, y0: 975, x1: 725, y1: 1026 } },
              { text: "you've", confidence: 95, bbox: { x0: 750, y0: 969, x1: 927, y1: 1045 } },
              { text: "|", confidence: 91, bbox: { x0: 1116, y0: 963, x1: 1124, y1: 1095 } },
            ],
          },
        ],
      },
      {
        lines: [
          {
            bbox: { x0: 0, y0: 1072, x1: 1345, y1: 1172 },
            words: [
              { text: "i", confidence: 13, bbox: { x0: 0, y0: 1148, x1: 13, y1: 1152 } },
              { text: "U", confidence: 76, bbox: { x0: 279, y0: 1106, x1: 321, y1: 1159 } },
              { text: "aren't", confidence: 87, bbox: { x0: 371, y0: 1096, x1: 534, y1: 1157 } },
              { text: "10.", confidence: 78, bbox: { x0: 692, y0: 1079, x1: 743, y1: 1132 } },
              { text: "doesn't", confidence: 77, bbox: { x0: 767, y0: 1072, x1: 969, y1: 1131 } },
              { text: "=", confidence: 96, bbox: { x0: 1260, y0: 1074, x1: 1345, y1: 1172 } },
            ],
          },
          {
            bbox: { x0: 413, y0: 1163, x1: 1350, y1: 1238 },
            words: [
              { text: "dn", confidence: 67, bbox: { x0: 413, y0: 1202, x1: 502, y1: 1220 } },
              { text: "I", confidence: 87, bbox: { x0: 695, y0: 1184, x1: 716, y1: 1238 } },
              { text: "contain", confidence: 90, bbox: { x0: 877, y0: 1179, x1: 946, y1: 1234 } },
              { text: "|", confidence: 76, bbox: { x0: 1034, y0: 1159, x1: 1069, y1: 1262 } },
              { text: "|", confidence: 61, bbox: { x0: 1114, y0: 1163, x1: 1129, y1: 1232 } },
              { text: "=", confidence: 48, bbox: { x0: 1264, y0: 1163, x1: 1350, y1: 1228 } },
            ],
          },
          {
            bbox: { x0: 280, y0: 1194, x1: 1350, y1: 1294 },
            words: [
              { text: "5", confidence: 74, bbox: { x0: 280, y0: 1213, x1: 325, y1: 1267 } },
              { text: "didn't", confidence: 77, bbox: { x0: 371, y0: 1201, x1: 523, y1: 1263 } },
              { text: ".", confidence: 65, bbox: { x0: 720, y0: 1231, x1: 726, y1: 1237 } },
              { text: "contain", confidence: 94, bbox: { x0: 774, y0: 1194, x1: 983, y1: 1236 } },
              { text: "|", confidence: 81, bbox: { x0: 1115, y0: 1232, x1: 1130, y1: 1294 } },
              { text: "=", confidence: 83, bbox: { x0: 1266, y0: 1218, x1: 1350, y1: 1270 } },
            ],
          },
          {
            bbox: { x0: 697, y0: 1260, x1: 1350, y1: 1343 },
            words: [
              { text: "12.", confidence: 81, bbox: { x0: 697, y0: 1289, x1: 742, y1: 1343 } },
              { text: "front", confidence: 94, bbox: { x0: 773, y0: 1283, x1: 921, y1: 1342 } },
              { text: "|", confidence: 89, bbox: { x0: 1116, y0: 1271, x1: 1132, y1: 1311 } },
              { text: "=", confidence: 93, bbox: { x0: 1267, y0: 1260, x1: 1350, y1: 1326 } },
            ],
          },
          {
            bbox: { x0: 283, y0: 1308, x1: 1350, y1: 1384 },
            words: [
              { text: "6.", confidence: 91, bbox: { x0: 283, y0: 1318, x1: 328, y1: 1373 } },
              { text: "won't", confidence: 83, bbox: { x0: 371, y0: 1308, x1: 533, y1: 1370 } },
              { text: ":", confidence: 54, bbox: { x0: 748, y0: 1336, x1: 753, y1: 1342 } },
              { text: "1", confidence: 52, bbox: { x0: 1114, y0: 1346, x1: 1132, y1: 1366 } },
              { text: "E", confidence: 68, bbox: { x0: 1268, y0: 1317, x1: 1350, y1: 1384 } },
            ],
          },
          {
            bbox: { x0: 0, y0: 1372, x1: 1348, y1: 1470 },
            words: [
              { text: "S", confidence: 89, bbox: { x0: 0, y0: 1372, x1: 47, y1: 1432 } },
              { text: "|", confidence: 79, bbox: { x0: 263, y0: 1447, x1: 267, y1: 1452 } },
              { text: "|", confidence: 61, bbox: { x0: 1047, y0: 1416, x1: 1049, y1: 1418 } },
              { text: "i", confidence: 21, bbox: { x0: 1116, y0: 1391, x1: 1138, y1: 1442 } },
              { text: "=", confidence: 96, bbox: { x0: 1269, y0: 1375, x1: 1348, y1: 1470 } },
            ],
          },
          {
            bbox: { x0: 0, y0: 1509, x1: 1342, y1: 1632 },
            words: [
              { text: "EAS", confidence: 15, bbox: { x0: 0, y0: 1511, x1: 230, y1: 1597 } },
              { text: "-", confidence: 87, bbox: { x0: 700, y0: 1541, x1: 723, y1: 1550 } },
              { text: "vi", confidence: 20, bbox: { x0: 1046, y0: 1542, x1: 1083, y1: 1589 } },
              { text: "=", confidence: 93, bbox: { x0: 1272, y0: 1509, x1: 1342, y1: 1632 } },
            ],
          },
          {
            bbox: { x0: 0, y0: 1602, x1: 1348, y1: 1721 },
            words: [
              { text: "—~4", confidence: 0, bbox: { x0: 0, y0: 1667, x1: 59, y1: 1721 } },
              { text: "T", confidence: 77, bbox: { x0: 555, y0: 1682, x1: 593, y1: 1721 } },
              { text: "pS", confidence: 13, bbox: { x0: 819, y0: 1703, x1: 1027, y1: 1708 } },
              { text: "H", confidence: 46, bbox: { x0: 1047, y0: 1602, x1: 1130, y1: 1708 } },
              { text: "=", confidence: 93, bbox: { x0: 1275, y0: 1634, x1: 1348, y1: 1707 } },
            ],
          },
          {
            bbox: { x0: 0, y0: 1664, x1: 1350, y1: 1800 },
            words: [
              { text: "7)", confidence: 1, bbox: { x0: 0, y0: 1708, x1: 139, y1: 1780 } },
              { text: "ANAL", confidence: 14, bbox: { x0: 193, y0: 1669, x1: 671, y1: 1772 } },
              { text: "Ee——e", confidence: 0, bbox: { x0: 667, y0: 1664, x1: 1122, y1: 1797 } },
              { text: "|", confidence: 39, bbox: { x0: 1143, y0: 1660, x1: 1190, y1: 1800 } },
            ],
          },
        ],
      },
    ],
  },
];

/** The shadow pass's read of the same picture, binarized. */
export const BROWSER_SHADOW_BLOCKS: OcrBlockInfo[] = [
  {
    paragraphs: [
      {
        lines: [
          {
            bbox: { x0: 0, y0: 0, x1: 1350, y1: 44 },
            words: [
              { text: "TERE", confidence: 0, bbox: { x0: 0, y0: 0, x1: 146, y1: 40 } },
              { text: "nin", confidence: 26, bbox: { x0: 209, y0: 0, x1: 319, y1: 37 } },
              { text: "eee", confidence: 38, bbox: { x0: 352, y0: 0, x1: 433, y1: 44 } },
              { text: "SESE", confidence: 0, bbox: { x0: 451, y0: 0, x1: 836, y1: 44 } },
              { text: "=", confidence: 83, bbox: { x0: 1222, y0: 8, x1: 1257, y1: 34 } },
              { text: "|", confidence: 73, bbox: { x0: 1343, y0: 0, x1: 1347, y1: 47 } },
            ],
          },
          {
            bbox: { x0: 3, y0: 32, x1: 1350, y1: 102 },
            words: [
              { text: "nmin", confidence: 22, bbox: { x0: 3, y0: 32, x1: 104, y1: 52 } },
              { text: "=", confidence: 49, bbox: { x0: 1224, y0: 32, x1: 1350, y1: 102 } },
            ],
          },
          {
            bbox: { x0: 7, y0: 201, x1: 1347, y1: 295 },
            words: [
              { text: "msumsumuES", confidence: 0, bbox: { x0: 7, y0: 213, x1: 437, y1: 295 } },
              { text: "EEE", confidence: 0, bbox: { x0: 453, y0: 201, x1: 665, y1: 272 } },
              { text: "Tote", confidence: 41, bbox: { x0: 681, y0: 242, x1: 770, y1: 258 } },
              { text: "sve", confidence: 31, bbox: { x0: 796, y0: 239, x1: 859, y1: 253 } },
              { text: "ose", confidence: 34, bbox: { x0: 905, y0: 233, x1: 974, y1: 246 } },
              { text: "\".", confidence: 2, bbox: { x0: 994, y0: 231, x1: 1023, y1: 295 } },
              { text: "o", confidence: 0, bbox: { x0: 1037, y0: 216, x1: 1099, y1: 283 } },
              { text: "Eo", confidence: 36, bbox: { x0: 1234, y0: 219, x1: 1347, y1: 293 } },
            ],
          },
          {
            bbox: { x0: 201, y0: 278, x1: 1098, y1: 429 },
            words: [
              { text: "“UNIT", confidence: 36, bbox: { x0: 11, y0: 283, x1: 547, y1: 429 } },
              { text: "20s", confidence: 0, bbox: { x0: 595, y0: 278, x1: 951, y1: 414 } },
              { text: "ff", confidence: 36, bbox: { x0: 1010, y0: 274, x1: 1350, y1: 364 } },
            ],
          },
          {
            bbox: { x0: 432, y0: 611, x1: 1350, y1: 677 },
            words: [
              { text: "Te", confidence: 11, bbox: { x0: 432, y0: 611, x1: 554, y1: 668 } },
              { text: "=", confidence: 80, bbox: { x0: 1245, y0: 635, x1: 1350, y1: 677 } },
            ],
          },
          {
            bbox: { x0: 345, y0: 650, x1: 1350, y1: 762 },
            words: [
              { text: "Spelling", confidence: 95, bbox: { x0: 345, y0: 666, x1: 624, y1: 753 } },
              { text: "Words", confidence: 96, bbox: { x0: 661, y0: 650, x1: 889, y1: 724 } },
              { text: "=", confidence: 96, bbox: { x0: 1245, y0: 663, x1: 1350, y1: 762 } },
            ],
          },
          {
            bbox: { x0: 374, y0: 750, x1: 1350, y1: 823 },
            words: [
              { text: ":", confidence: 24, bbox: { x0: 374, y0: 792, x1: 382, y1: 810 } },
              { text: "7.", confidence: 91, bbox: { x0: 679, y0: 771, x1: 709, y1: 823 } },
              { text: "couldn't", confidence: 90, bbox: { x0: 811, y0: 759, x1: 959, y1: 819 } },
              { text: "=", confidence: 96, bbox: { x0: 1248, y0: 750, x1: 1350, y1: 806 } },
            ],
          },
          {
            bbox: { x0: 283, y0: 782, x1: 1346, y1: 863 },
            words: [
              { text: "|", confidence: 55, bbox: { x0: 283, y0: 796, x1: 300, y1: 848 } },
              { text: "I've", confidence: 88, bbox: { x0: 347, y0: 793, x1: 446, y1: 847 } },
              { text: "a", confidence: 25, bbox: { x0: 714, y0: 782, x1: 808, y1: 822 } },
              { text: "=", confidence: 96, bbox: { x0: 1248, y0: 793, x1: 1346, y1: 863 } },
            ],
          },
          {
            bbox: { x0: 279, y0: 862, x1: 1293, y1: 950 },
            words: [
              { text: "2", confidence: 73, bbox: { x0: 279, y0: 898, x1: 314, y1: 950 } },
              { text: "let's", confidence: 42, bbox: { x0: 351, y0: 893, x1: 457, y1: 949 } },
              { text: "8.", confidence: 94, bbox: { x0: 681, y0: 872, x1: 726, y1: 925 } },
              { text: "wouldn't", confidence: 76, bbox: { x0: 746, y0: 862, x1: 986, y1: 923 } },
              { text: "z", confidence: 32, bbox: { x0: 1250, y0: 876, x1: 1293, y1: 940 } },
            ],
          },
          {
            bbox: { x0: 277, y0: 969, x1: 928, y1: 1056 },
            words: [
              { text: "3", confidence: 92, bbox: { x0: 277, y0: 1001, x1: 314, y1: 1056 } },
              { text: "cant", confidence: 86, bbox: { x0: 370, y0: 992, x1: 505, y1: 1051 } },
              { text: "9", confidence: 48, bbox: { x0: 679, y0: 975, x1: 725, y1: 1027 } },
              { text: "youve", confidence: 49, bbox: { x0: 749, y0: 969, x1: 928, y1: 1045 } },
              { text: "EL", confidence: 0, bbox: { x0: 1117, y0: 962, x1: 1293, y1: 1042 } },
            ],
          },
          {
            bbox: { x0: 279, y0: 1072, x1: 1350, y1: 1160 },
            words: [
              { text: "4", confidence: 38, bbox: { x0: 279, y0: 1106, x1: 311, y1: 1160 } },
              { text: "grent", confidence: 78, bbox: { x0: 370, y0: 1096, x1: 535, y1: 1157 } },
              { text: "0.", confidence: 62, bbox: { x0: 691, y0: 1079, x1: 744, y1: 1133 } },
              { text: "doesn't", confidence: 92, bbox: { x0: 766, y0: 1072, x1: 970, y1: 1131 } },
              { text: "I", confidence: 10, bbox: { x0: 1119, y0: 1077, x1: 1124, y1: 1149 } },
              { text: "=", confidence: 77, bbox: { x0: 1259, y0: 1073, x1: 1350, y1: 1159 } },
            ],
          },
          {
            bbox: { x0: 278, y0: 1176, x1: 1350, y1: 1271 },
            words: [
              { text: "5", confidence: 82, bbox: { x0: 278, y0: 1212, x1: 315, y1: 1268 } },
              { text: "didn't", confidence: 79, bbox: { x0: 371, y0: 1201, x1: 524, y1: 1263 } },
              { text: "Il", confidence: 72, bbox: { x0: 694, y0: 1184, x1: 726, y1: 1239 } },
              { text: "contain", confidence: 17, bbox: { x0: 773, y0: 1178, x1: 984, y1: 1236 } },
              { text: "|", confidence: 79, bbox: { x0: 1031, y0: 1170, x1: 1067, y1: 1275 } },
              { text: "§", confidence: 67, bbox: { x0: 1119, y0: 1194, x1: 1124, y1: 1248 } },
              { text: "=", confidence: 50, bbox: { x0: 1264, y0: 1176, x1: 1350, y1: 1271 } },
            ],
          },
          {
            bbox: { x0: 282, y0: 1282, x1: 1350, y1: 1373 },
            words: [
              { text: "6.", confidence: 91, bbox: { x0: 282, y0: 1317, x1: 318, y1: 1373 } },
              { text: "won't", confidence: 91, bbox: { x0: 371, y0: 1307, x1: 533, y1: 1371 } },
              { text: "12.", confidence: 94, bbox: { x0: 697, y0: 1289, x1: 753, y1: 1344 } },
              { text: "front", confidence: 95, bbox: { x0: 772, y0: 1282, x1: 921, y1: 1343 } },
              { text: "|", confidence: 32, bbox: { x0: 1118, y0: 1321, x1: 1126, y1: 1361 } },
              { text: "=", confidence: 83, bbox: { x0: 1266, y0: 1288, x1: 1350, y1: 1371 } },
            ],
          },
          {
            bbox: { x0: 1115, y0: 1404, x1: 1350, y1: 1456 },
            words: [
              { text: ";", confidence: 0, bbox: { x0: 1115, y0: 1406, x1: 1128, y1: 1452 } },
              { text: "=", confidence: 72, bbox: { x0: 1268, y0: 1404, x1: 1350, y1: 1456 } },
            ],
          },
          {
            bbox: { x0: 4, y0: 1493, x1: 1350, y1: 1546 },
            words: [
              { text: "CI", confidence: 33, bbox: { x0: 4, y0: 1503, x1: 54, y1: 1545 } },
              { text: "8", confidence: 17, bbox: { x0: 177, y0: 1514, x1: 229, y1: 1546 } },
              { text: "1", confidence: 79, bbox: { x0: 1119, y0: 1494, x1: 1127, y1: 1533 } },
              { text: "=", confidence: 86, bbox: { x0: 1271, y0: 1493, x1: 1350, y1: 1546 } },
            ],
          },
          {
            bbox: { x0: 0, y0: 1628, x1: 1350, y1: 1700 },
            words: [
              { text: "_", confidence: 22, bbox: { x0: 0, y0: 1685, x1: 54, y1: 1691 } },
              { text: "HA", confidence: 5, bbox: { x0: 1046, y0: 1643, x1: 1124, y1: 1700 } },
              { text: "=", confidence: 45, bbox: { x0: 1274, y0: 1628, x1: 1350, y1: 1683 } },
            ],
          },
          {
            bbox: { x0: 192, y0: 1675, x1: 1350, y1: 1725 },
            words: [
              { text: "—", confidence: 61, bbox: { x0: 192, y0: 1714, x1: 399, y1: 1723 } },
              { text: "sn", confidence: 2, bbox: { x0: 653, y0: 1711, x1: 761, y1: 1719 } },
              { text: "—", confidence: 0, bbox: { x0: 852, y0: 1702, x1: 1061, y1: 1723 } },
              { text: "=", confidence: 95, bbox: { x0: 1274, y0: 1675, x1: 1350, y1: 1725 } },
            ],
          },
          {
            bbox: { x0: 0, y0: 1702, x1: 1350, y1: 1793 },
            words: [
              { text: "—", confidence: 79, bbox: { x0: 0, y0: 1724, x1: 60, y1: 1782 } },
              { text: "7.", confidence: 88, bbox: { x0: 79, y0: 1707, x1: 140, y1: 1779 } },
              { text: "tav", confidence: 0, bbox: { x0: 207, y0: 1702, x1: 375, y1: 1763 } },
              { text: "H", confidence: 50, bbox: { x0: 1046, y0: 1708, x1: 1115, y1: 1761 } },
              { text: "EZ", confidence: 24, bbox: { x0: 1274, y0: 1716, x1: 1350, y1: 1793 } },
            ],
          },
        ],
      },
    ],
  },
];
