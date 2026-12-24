#!/usr/bin/env python3
"""Regenerate the S65 Lab illustration's removable geometric detail layer.

Python 3.9+, NumPy. Run: python tools/refine.py assets/s65.glb rebuilt.glb
Add --base to extract the original, undetailed GLB instead. No sidecar assets.
Dimensions below are illustrative, in the original meshes' local millimetres.
"""
import argparse
import json
import struct
from collections import defaultdict
from math import cos, sin, pi, radians
from pathlib import Path

import numpy as np

Z = np.eye(3)
Y = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]])
BACK = np.diag([1, -1, -1])
ORIGIN = (0., 0., 0.)
MARKER = "s65LabDetail"
TAU = 2 * pi


def read_glb(filename):
    raw = filename.read_bytes()
    magic, version, length, n, kind = struct.unpack_from("<4sIII4s", raw)
    if (magic, version, length, kind) != (b"glTF", 2, len(raw), b"JSON"):
        raise ValueError("Expected a binary glTF 2 file")
    doc = json.loads(raw[20:20+n])
    data = bytearray(raw[28+n:])
    if struct.unpack_from("<I4s", raw, 20+n) != (len(data), b"BIN\0"):
        raise ValueError("Expected a single embedded binary chunk")
    if doc.get("extras", {}).get("uniqueTriangles") is None:
        raise ValueError("Expected the S65 Lab illustration")
    layer = doc["extras"].pop(MARKER, None)
    if layer:
        if layer["version"] != 1 or layer["sizes"] != [
            len(doc["accessors"]), len(doc["bufferViews"]), len(data)
        ]:
            raise ValueError("Unexpected edits after detail pass. Supply the original base GLB.")
        accessors, views, size = layer["base"]
        for mesh in doc["meshes"]:
            mesh["primitives"][:] = [p for p in mesh["primitives"] if p["indices"] < accessors]
        del doc["accessors"][accessors:]
        del doc["bufferViews"][views:]
        del data[size:]
    return doc, data


def write_glb(filename, doc, data):
    counts = [sum(doc["accessors"][p["indices"]]["count"] // 3 for p in m["primitives"])
              for m in doc["meshes"]]
    doc["extras"]["uniqueTriangles"] = sum(counts)
    doc["extras"]["drawnTriangles"] = sum(counts[n["mesh"]] for n in doc["nodes"] if "mesh" in n)
    doc["buffers"][0]["byteLength"] = len(data)
    js = json.dumps(doc, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode()
    js += b" " * (-len(js) % 4)
    total = 28 + len(js) + len(data)
    with filename.open("wb") as out:
        out.write(struct.pack("<4sIII4s", b"glTF", 2, total, len(js), b"JSON"))
        out.write(js)
        out.write(struct.pack("<I4s", len(data), b"BIN\0"))
        out.write(data)
    print(f'{filename}: {sum(counts):,} triangles, {doc["extras"]["drawnTriangles"]:,} instanced, {total:,} B')


class Detail:
    """Group by existing mesh and metal finish to preserve rigging and instancing."""
    def __init__(self):
        self.parts = defaultdict(list)

    def turn(self, mesh, material, profile, center=ORIGIN, axis=Z, n=48, arc=None, flats=False):
        """Turn a CCW closed (radius, height) section with crisp profile edges.

        Optional angular cuts have capped ends and require convex profiles.
        All radii are nonzero, so no coincident triangles on the rotation axis.
        """
        start, end = arc if arc else (0., TAU)
        angles = np.linspace(start, end, n + int(arc is not None), endpoint=arc is not None)
        uv = np.column_stack((np.cos(angles), np.sin(angles), np.zeros(len(angles))))
        idx = np.arange(n)
        nxt = (idx + 1) % len(angles)
        section = np.asarray(profile, dtype=float)
        rings = section[:, 0, None, None] * uv[None, :, :]
        rings[:, :, 2] = section[:, 1, None]
        chunks = self.parts[mesh, material]
        for i, (dr, dh) in enumerate(np.roll(section, -1, axis=0) - section):
            p = rings[i]
            q = rings[(i+1) % len(rings)]
            norm = uv * dh
            norm[:, 2] = -dr
            norm /= np.hypot(dr, dh)
            if flats:
                f = norm[idx] + norm[nxt]
                f /= np.linalg.norm(f, axis=1, keepdims=True)
                xyz = np.vstack((p[idx], p[nxt], q[idx], q[nxt]))
                normal = np.tile(f, (4, 1))
                j = idx + n
                stride = 2*n
            else:
                xyz = np.vstack((p, q))
                normal = np.vstack((norm, norm))
                j = nxt
                stride = len(angles)
            faces = np.vstack((np.column_stack((idx, j, idx+stride)),
                               np.column_stack((j, j+stride, idx+stride))))
            chunks.append((center + xyz @ axis.T, normal @ axis.T, faces))
        if arc:
            for k, sign in [(0, -1), (-1, 1)]:
                xyz = rings[:, k, :]
                normal = sign * np.array([-uv[k, 1], uv[k, 0], 0.])
                faces = np.array([[0, i, i+1] for i in range(1, len(section)-1)])
                if sign == 1:
                    faces = faces[:, ::-1]
                chunks.append((center + xyz @ axis.T, np.tile(normal @ axis.T, (len(section), 1)), faces))

    def rim(self, mesh, material, ri, ro, lo, hi, bevel, *args, **kwargs):
        """Closed annular extrusion with chamfers on the exposed edges."""
        b = bevel
        if not (0 < b < ro-ri and 2*b < hi-lo and ri > 0):
            raise ValueError((mesh, ri, ro, lo, hi, bevel))
        profile = [(ri, lo), (ro-b, lo), (ro, lo+b), (ro, hi-b), (ro-b, hi), (ri, hi)]
        self.turn(mesh, material, profile, *args, **kwargs)

    def append_to(self, doc, data):
        meshes = {m["name"]: m for m in doc["meshes"]}
        finishes = {m["name"]: i for i, m in enumerate(doc["materials"])}

        def sizes():
            return [len(doc["accessors"]), len(doc["bufferViews"]), len(data)]

        def stream(array, kind, bounds=False):
            elements = kind != 5126
            a = dict(bufferView=len(doc["bufferViews"]), componentType=kind,
                     type="SCALAR" if elements else "VEC3", count=len(array))
            if bounds:
                a.update(min=array.min(axis=0).tolist(), max=array.max(axis=0).tolist())
            doc["bufferViews"].append(dict(buffer=0, byteOffset=len(data), byteLength=array.nbytes,
                                           target=34963 if elements else 34962))
            data.extend(array.tobytes())
            data.extend(b"\0" * (-len(data) % 4))
            doc["accessors"].append(a)
            return len(doc["accessors"])-1

        base = sizes()
        for (name, finish), pieces in self.parts.items():
            positions, normals, faces = zip(*pieces)
            xyz = (np.vstack(positions) * 0.001).astype("<f4")
            norm = np.vstack(normals).astype("<f4")
            offsets = np.cumsum([0] + [len(x) for x in positions[:-1]])
            indices = np.vstack([f + off for f, off in zip(faces, offsets)]).ravel()
            if not (len(xyz) < 65535 and 0 <= indices.min() and indices.max() < len(xyz)):
                raise ValueError(f"Unsupported vertex count in {name}")
            attrs = dict(POSITION=stream(xyz, 5126, True), NORMAL=stream(norm, 5126))
            meshes[name]["primitives"].append(dict(attributes=attrs,
                                                  indices=stream(indices.astype("<u2"), 5123),
                                                  material=finishes[finish]))
        doc["extras"][MARKER] = dict(version=1, base=base, sizes=sizes())


def reciprocating(d):
    # Carry the graphite thrust pads down from the crown on two relieved skirts.
    profile = [(41.86, -21.75), (42.65, -22.70), (44.82, -22.70), (45.57, -22.14),
               (45.80, -20.25), (45.82, -7.), (45.78, 5.88), (42.20, 6.75)]
    for a in (0., pi):
        d.turn("piston", "forged piston", profile, axis=Y, n=48, arc=(a-.635, a+.635))
    for axis in (Z, BACK):
        d.rim("piston", "inlet face", 12.12, 14.93, 29.01, 29.56, .19, axis=axis, n=64)

    # The crankshaft mounting holes remain open, including the rear counterbores.
    for name, count, r, face, ri, ro in [("fly", 8, 34.84, 42.14, 6.33, 7.36),
                                         ("drivenose", 6, 15.81, 123., 2.57, 3.28)]:
        for i in range(count):
            t = TAU*i/count
            d.rim(name, "machined", ri, ro, face-.13, face+.25, .11,
                  (-r*sin(t), r*cos(t), 0), n=28)
    d.rim("fly", "ring face", 44.6, 46.23, 41.98, 42.36, .11, n=96)
    d.rim("drivenose", "nitrided", 20.66, 21.61, 94.18, 96.86, .36, n=64)
    d.rim("drivenose", "machined", 20.72, 21.22, 97.26, 98.21, .17, n=64)


def induction(d):
    # Final section of the swept trumpet lies on its own tilted plane.
    a = radians(41.)
    lip = np.array([[cos(a), 0, sin(a)], [-sin(a), 0, cos(a)], [0, -1, 0]])
    d.turn("horn", "inlet face", [(34.45, -.12), (35.86, -.14), (35.84, .23),
                                 (35.61, .51), (35.29, .62), (34.98, .62),
                                 (34.57, .44), (34.41, .21)], (15.6, 82, 0), lip, n=96)
    for h in (21.43, 28.9):
        d.rim("horn", "machined", 30.78, 31.79, h-.4, h+.4, .19, axis=Y, n=64)
    screw = (-32.67, 25.17, 0)
    d.rim("horn", "polished", 1.22, 3.74, 9.48, 10.5, .25, screw, n=24)
    d.rim("horn", "bolts", 1.45, 3.28, 10.38, 12.67, .30, screw, n=6, flats=True)
    d.rim("horn", "bolts", 1.05, 2.57, 9.75, 11.2, .20, screw, BACK, n=18)

    # Keep moving hardware attached to the butterfly, never to the fixed throat.
    for axis in (Y, Y @ BACK):
        d.rim("butterfly", "butterfly", 22.51, 23.68, .59, .78, .06, axis=axis, n=80)
    for z in (-11.45, 11.45):
        d.rim("butterfly", "machined", 1.83, 3.55, 3.32, 4.18, .16, (0, 0, z), Y, n=20)
    for x in (-25.1, 25.1):
        for z in (-25.1, 25.1):
            d.rim("itb", "inlet face", 2.77, 5.13, -20.18, -19.46, .18, (x, 0, z), Y, n=20)
    d.rim("itb", "machined", 27.85, 28.95, -18.96, -16.02, .48, axis=Y, n=64)
    d.rim("itb", "ring face", 27.79, 28.55, -14.99, -13.79, .23, axis=Y, n=64)

    line = (59., -13., 0.)
    for axis in (Z, BACK):
        for z in (49., 147.):
            for h in (z-9, z+9):
                d.rim("rail", "machined", 7.44, 8.74, h-1.22, h+1.22, .39, line, axis, n=24)
        d.rim("rail", "steel", 2.4, 8.27, 199.32, 202.01, .44, line, axis, n=28)
        d.rim("rail", "ring face", 2.43, 9.65, 201.7, 208.3, .71, line, axis, n=6, flats=True)
        d.rim("rail", "nitrided", 2.41, 5.88, 208.12, 210.45, .38, line, axis, n=24)


def timing(d):
    d.rim("phaser", "machined", 19.41, 23.12, 10.39, 11.64, .41, n=80)
    d.rim("phaser", "ring face", 20.17, 21.11, 11.55, 11.95, .12, n=80)
    for i in range(6):
        a = TAU*i/6
        c = (-28.7*sin(a), 28.7*cos(a), 0)
        d.rim("phaser", "inlet face", 2.63, 5.09, 10.41, 11.13, .22, c, n=24)
        # Leave the existing index marks at radius 32 mm uncovered.
        d.turn("phaser", "machined", [(25., 10.41), (30.26, 10.41), (30.26, 10.89),
                                      (29.82, 11.28), (25.44, 11.28), (25., 10.89)],
               n=12, arc=(a-.267, a+.267))
    pump = (0, 169, 0)
    d.turn("frontplate", "inlet face",
           [(6.04, 38.49), (21.95, 38.49), (21.95, 39.12), (21.02, 39.96),
            (17.21, 39.96), (15.39, 41.67), (15.39, 43.1), (14.74, 43.8),
            (6.83, 43.8), (6.04, 42.98)], pump, n=72)
    d.rim("frontplate", "nitrided", 9.03, 10.72, 43.72, 44.34, .19, pump, n=48)
    d.rim("frontplate", "machined", 24.31, 28.72, 38.65, 39.29, .28, pump, n=80)
    for i in range(5):
        a = TAU*i/5
        d.rim("frontplate", "bolts", 3.41, 6.25, 36.52, 38.44, .31,
              (-38.51*sin(a), 169+38.51*cos(a), 0), n=24)
    for sign in (-1, 1):
        for x, y in [(97, -87), (90, -58), (93, -31), (94, 11), (83, 51), (60, 74),
                     (42, 94), (32, 126), (28, 217), (22, 234), (62, -105)]:
            d.rim("frontplate", "inlet face", 4.41, 7.92, 17.04, 18.57, .23, (sign*x, y, 0), n=20)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--base", action="store_true", help="Extract the pre-detail engine")
    args = parser.parse_args()
    if args.output.resolve() == args.input.resolve():
        parser.error("Use a different path for the output")
    doc, data = read_glb(args.input)
    if not args.base:
        layer = Detail()
        reciprocating(layer)
        induction(layer)
        timing(layer)
        layer.append_to(doc, data)
    write_glb(args.output, doc, data)


if __name__ == "__main__":
    main()
