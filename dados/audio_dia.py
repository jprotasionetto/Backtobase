import json, re, subprocess, sys, os
# uso: python3 -I audio_dia.py blivre.json estudo.txt "Gn.8,Gn.9,Sl.3,Sl.4" saida.mp3 voz.onnx
bib_path, est_path, chs, out, voz = sys.argv[1:6]
NOMES = {"Gn":"Gênesis","Êx":"Êxodo","Lv":"Levítico","Nm":"Números","Dt":"Deuteronômio","Js":"Josué","Jz":"Juízes","Rt":"Rute","1Sm":"Primeiro Samuel","2Sm":"Segundo Samuel","1Rs":"Primeiro Reis","2Rs":"Segundo Reis","1Cr":"Primeiro Crônicas","2Cr":"Segundo Crônicas","Ed":"Esdras","Ne":"Neemias","Et":"Ester","Jó":"Jó","Sl":"Salmo","Pv":"Provérbios","Ec":"Eclesiastes","Ct":"Cantares","Is":"Isaías","Jr":"Jeremias","Lm":"Lamentações","Ez":"Ezequiel","Dn":"Daniel","Os":"Oseias","Jl":"Joel","Am":"Amós","Ob":"Obadias","Jn":"Jonas","Mq":"Miqueias","Na":"Naum","Hc":"Habacuque","Sf":"Sofonias","Ag":"Ageu","Zc":"Zacarias","Ml":"Malaquias","Mt":"Mateus","Mc":"Marcos","Lc":"Lucas","Jo":"João","At":"Atos","Rm":"Romanos","1Co":"Primeira Coríntios","2Co":"Segunda Coríntios","Gl":"Gálatas","Ef":"Efésios","Fp":"Filipenses","Cl":"Colossenses","1Ts":"Primeira Tessalonicenses","2Ts":"Segunda Tessalonicenses","1Tm":"Primeira Timóteo","2Tm":"Segunda Timóteo","Tt":"Tito","Fm":"Filemom","Hb":"Hebreus","Tg":"Tiago","1Pe":"Primeira Pedro","2Pe":"Segunda Pedro","1Jo":"Primeira João","2Jo":"Segunda João","3Jo":"Terceira João","Jd":"Judas","Ap":"Apocalipse"}
bib = json.load(open(bib_path, encoding="utf-8"))
partes = []
for k in chs.split(","):
    ab, c = k.split("."); c = int(c)
    nome = NOMES.get(ab, ab)
    cab = f"{nome} {c}." if ab == "Sl" else f"{nome}, capítulo {c}."
    vs = []
    for v in bib[ab][c-1]:
        v = re.sub(r"〔(.*?)〕\s*", r"\1. ", v)
        v = v.replace("[", "").replace("]", "")
        vs.append(v)
    partes.append(cab + "\n" + "\n".join(vs))
estudo = open(est_path, encoding="utf-8").read()
estudo = re.sub(r"[📖📊▓░]", "", estudo)
estudo = re.sub(r"https?://\S+", "", estudo)
# leitura de referências: "Gênesis 8.1" -> "Gênesis 8, versículo 1"
estudo = re.sub(r"(\d+)\.(\d+)", r"\1, versículo \2", estudo)
texto = "Leitura bíblica do dia.\n\n" + "\n\n".join(partes) + "\n\nAgora, o estudo do dia.\n\n" + estudo
texto = texto.replace("SENHOR", "Senhor")
wav = out[:-4] + ".wav"
subprocess.run([sys.executable, "-m", "piper", "-m", voz, "-f", wav, "--sentence_silence", "0.35"], input=texto.encode("utf-8"), check=True)
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav, "-ac", "1", "-b:a", "64k", out], check=True)
os.remove(wav)
d = subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",out],capture_output=True,text=True).stdout.strip()
print("ok", out, round(float(d)/60,1), "min")
