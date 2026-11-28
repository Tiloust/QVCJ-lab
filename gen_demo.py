import json, random, hashlib, os
random.seed(26); rows = []
K = ["clarte","charge","efficacite","decision","reutil"]
for i in range(88):
    h = hashlib.sha256(f"E{i}".encode()).hexdigest(); g = "Intervention" if i < 60 else "Témoin"
    sess = "Conflans_Vague1_Matin" if i % 2 == 0 else "Conflans_Vague2_Aprem"
    base = {k: random.randint(3, 7) for k in K}
    rows.append({"time":"T0","codeHash":h,"groupe":g,"session":sess,"durationSec":random.randint(20,200),**base,"verbatim":""})
    if random.random() < .85:
        gain = 1.5 if g == "Intervention" else 0.2
        rows.append({"time":"T1","codeHash":h,"groupe":g,"session":sess,"durationSec":random.randint(8,200),
            **{k: max(1,min(10,round(v+random.gauss(gain,1)))) for k,v in base.items()},
            "verbatim": random.choice(["Très clair, merci","Un peu rapide","Plus d'exemples sur Parcoursup"])})
os.makedirs("data", exist_ok=True)
json.dump(rows, open("data/demo_conflans_2026.json","w",encoding="utf-8"), ensure_ascii=False)
