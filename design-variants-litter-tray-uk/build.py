"""Склеивает src/*.html в index.html по алфавиту имён файлов.

Запуск:  python build.py
Проверка:  python build.py --check   (только список частей и размер, без записи)
"""
import os
import sys
import tempfile

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "src")
OUT = os.path.join(HERE, "index.html")


def parts():
    return sorted(f for f in os.listdir(SRC) if f.endswith(".html"))


def main():
    files = parts()
    chunks = []
    for name in files:
        path = os.path.join(SRC, name)
        with open(path, encoding="utf-8") as fh:
            body = fh.read()
        chunks.append(body.rstrip() + "\n")
        print(f"  {name:28s} {len(body)/1024:7.1f} KB")
    html = "\n".join(chunks)
    print(f"  {'ИТОГО':28s} {len(html)/1024:7.1f} KB  ({len(files)} частей)")
    if "--check" in sys.argv:
        return
    fd, tmp = tempfile.mkstemp(dir=HERE, suffix=".tmp")
    with os.fdopen(fd, "w", encoding="utf-8") as fh:
        fh.write(html)
    os.replace(tmp, OUT)
    print(f"  записано: {OUT}")


if __name__ == "__main__":
    main()
