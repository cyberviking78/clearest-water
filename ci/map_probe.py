import json, os, sys, random, time
sys.path.insert(0, "src/pipeline/land"); sys.path.insert(0, "src/pipeline")
os.environ["CHECKS_CACHE"] = "/tmp/chk.json"
import checks as CK
C0 = json.load(open("src/pipeline/land/checks.json"))
random.seed(3)
near = [p for p, c in C0.items() if c.get("n") and c["n"][0] is not None and c["n"][0] <= 40]
rest = [p for p in C0 if p not in near]
pick = random.sample(near, 25) + random.sample(rest, 35)
cands = [[p, C0[p]["ll"][0], C0[p]["ll"][1], 1.0] for p in pick]
json.dump({p: C0[p] for p in pick}, open("/tmp/chk.json", "w"))
t = time.time(); C = CK.run(cands, threads=8, parts="fpwb"); print("took", round(time.time() - t, 1), "s")
for p in pick:
    c = C[p]; print(p, c["ll"], "n", (c.get("n") or [None])[:3], "| f", c.get("f"), "| p", c.get("p"), "| w", c.get("w"), "| b", c.get("b"))
