"""Gera o áudio de cada dia do plano (leitura + estudo) com Piper e, se pedido, publica no Supabase.

Instalação (uma vez, na sua máquina):
  pip install piper-tts          # voz neural local, sem API
  ffmpeg instalado no sistema     # converte para MP3
  Voz em português: baixe pt_BR-faber-medium.onnx e pt_BR-faber-medium.onnx.json
  em https://huggingface.co/rhasspy/piper-voices/tree/main/pt/pt_BR/faber/medium

Uso (na raiz do repositório):
  python3 -I dados/gerar_audios.py --voz ~/vozes/pt_BR-faber-medium.onnx --de 1 --ate 7
  python3 -I dados/gerar_audios.py --voz ... --de 1 --ate 365 --publicar

--publicar envia cada MP3 para o bucket "audios" do Storage e grava url_audio na tabela estudos.
Precisa de SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ambiente (chave secreta: só na sua máquina).
Os MP3 ficam em dados/audios/ (fora do git). Dias já gerados são pulados; use --refazer para gerar de novo.
"""

import argparse
import json
import os
import subprocess
import sys
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DADOS = RAIZ / "packages" / "data"
SAIDA = Path(__file__).resolve().parent / "audios"
BUCKET = "audios"


def publicar(arquivo: Path, dia: int, url_base: str, chave: str) -> str:
    cab = {"Authorization": f"Bearer {chave}", "apikey": chave}
    destino = f"{url_base}/storage/v1/object/{BUCKET}/{arquivo.name}"
    req = urllib.request.Request(
        destino,
        data=arquivo.read_bytes(),
        method="POST",
        headers={**cab, "Content-Type": "audio/mpeg", "x-upsert": "true", "Cache-Control": "max-age=31536000"},
    )
    urllib.request.urlopen(req).read()
    publico = f"{url_base}/storage/v1/object/public/{BUCKET}/{arquivo.name}"
    req = urllib.request.Request(
        f"{url_base}/rest/v1/estudos?on_conflict=dia",
        data=json.dumps({"dia": dia, "url_audio": publico}).encode(),
        method="POST",
        headers={**cab, "Content-Type": "application/json", "Prefer": "resolution=merge-duplicates,return=minimal"},
    )
    urllib.request.urlopen(req).read()
    return publico


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--voz", required=True, help="arquivo .onnx da voz Piper")
    ap.add_argument("--de", type=int, default=1)
    ap.add_argument("--ate", type=int, default=365)
    ap.add_argument("--publicar", action="store_true")
    ap.add_argument("--refazer", action="store_true")
    a = ap.parse_args()

    url_base = os.environ.get("SUPABASE_URL", "").rstrip("/")
    chave = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    if a.publicar and not (url_base and chave):
        sys.exit("Para --publicar, defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.")

    plano = {d["dia"]: d for d in json.loads((DADOS / "raw" / "plano.json").read_text(encoding="utf-8"))}
    SAIDA.mkdir(exist_ok=True)
    for dia in range(max(1, a.de), min(365, a.ate) + 1):
        mp3 = SAIDA / f"dia-{dia:03d}.mp3"
        estudo = DADOS / "estudos" / f"dia-{dia:03d}.txt"
        if not estudo.exists():
            print(f"dia {dia}: sem estudo, pulando")
            continue
        if a.refazer or not mp3.exists():
            subprocess.run(
                [sys.executable, "-I", str(Path(__file__).with_name("audio_dia.py")),
                 str(DADOS / "raw" / "blivre.json"), str(estudo), ",".join(plano[dia]["chs"]), str(mp3), a.voz],
                check=True,
            )
        else:
            print(f"dia {dia}: já existe {mp3.name}")
        if a.publicar:
            print(f"dia {dia}: publicado em {publicar(mp3, dia, url_base, chave)}")


if __name__ == "__main__":
    main()
