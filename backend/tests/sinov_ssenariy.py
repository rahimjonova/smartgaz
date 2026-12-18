"""SmartGaz API — biznes-qoidalarni tekshiruvchi sinov ssenariysi.

Ishlatish (API ishga tushirilgan va baza bo'sh bo'lishi kerak):
    uvicorn app.main:app --port 8000          # 1-terminal
    python tests/sinov_ssenariy.py            # 2-terminal

API kalitlari .env dagi qiymatlar bilan bir xil bo'lishi kerak (yoki muhit o'zgaruvchilari orqali bering).
Har bir tekshiruv "OK" yoki "XATO" bilan chiqadi; oxirida umumiy natija.
"""

import json
import os
import sys
import urllib.error
import urllib.request

BASE = os.getenv("SG_API", "http://localhost:8000/api/v1")
ADMIN = {"X-API-Key": os.getenv("ADMIN_API_KEY", "change-me-admin-key-0000")}
DRIVER = {"X-API-Key": os.getenv("DRIVER_API_KEY", "change-me-driver-key-000")}
SERVICE = {"X-API-Key": os.getenv("SERVICE_API_KEY", "change-me-service-key-00")}
REGION, DISTRICT = "Farg'ona viloyati", "Oltiariq"
natijalar: list[bool] = []


def call(method: str, path: str, headers: dict, body: dict | None = None) -> tuple[int, object]:
    req = urllib.request.Request(
        BASE + path,
        method=method,
        headers={**headers, "Content-Type": "application/json"},
        data=json.dumps(body).encode() if body is not None else None,
    )
    try:
        with urllib.request.urlopen(req) as r:
            return r.status, json.loads(r.read() or b"null")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()


def tekshir(nomi: str, shart: bool) -> None:
    natijalar.append(shart)
    print(("OK   " if shart else "XATO ") + nomi)


def fuqaro(tg: int, mahalla: str, ko_cha: str, uy: str) -> int:
    st, u = call("POST", "/users/register", SERVICE, {
        "telegram_id": tg, "full_name": f"Sinov Fuqaro {tg}", "phone_number": f"+9989000{tg:05d}",
        "region": REGION, "district": DISTRICT, "mahalla": mahalla, "street": ko_cha, "house_number": uy,
    })
    assert st == 201, (st, u)
    return u["id"]


def main() -> None:
    tekshir("API kalitisiz so'rov rad etiladi (401)", call("GET", "/admin/stats", {})[0] == 401)
    tekshir("Haydovchi kaliti admin bo'limiga kira olmaydi (403)", call("GET", "/admin/stats", DRIVER)[0] == 403)

    st, d = call("POST", "/admin/drivers", ADMIN, {"full_name": "Sinov Haydovchi", "phone_number": "+998909990011",
                                                   "car_number": "40 S 001 SG", "capacity": 60})
    driver_id = d["id"]

    # --- Antifrod: bitta xonadon (apostrof va bo'shliq boshqacha yozilgan)
    u1 = fuqaro(10001, "Navbahor", "Bog'bon", "12")
    u2 = fuqaro(10002, "Navbahor", "Bogʻbon", "12 ")
    tekshir("Navbatga turish", call("POST", "/orders/create", SERVICE, {"user_id": u1})[0] == 201)
    tekshir("Xuddi shu xonadondan ikkinchi navbat rad etiladi", call("POST", "/orders/create", SERVICE, {"user_id": u2})[0] == 409)

    # --- Marshrut sanasi
    st, _ = call("POST", "/admin/routes", ADMIN, {"driver_id": driver_id, "region": REGION, "district": DISTRICT,
                                                  "mahalla_name": "Navbahor", "allocated_cylinders": 5, "date": "2020-01-01"})
    tekshir("O'tgan sanaga marshrut yaratib bo'lmaydi (422)", st == 422)

    # --- FIFO: navbatdan tashqari topshirishda navbat tartibi buzilmaydi
    ids = []
    for i in range(4):
        u = fuqaro(20000 + i, "Yangiobod", "Yoshlik", str(i + 1))
        ids.append(call("POST", "/orders/create", SERVICE, {"user_id": u})[1]["id"])
    st, r = call("POST", "/admin/routes", ADMIN, {"driver_id": driver_id, "region": REGION, "district": DISTRICT,
                                                  "mahalla_name": "Yangiobod", "allocated_cylinders": 2})
    call("POST", f"/routes/{r['id']}/start", DRIVER, {"driver_id": driver_id})
    tekshir("Navbatda oxirgi turgan xonadon ballonni oldinroq ola olmaydi",
            call("POST", f"/orders/{ids[3]}/complete", DRIVER, {"driver_id": driver_id})[0] == 409)
    tekshir("Navbatdagi 1-xonadonga topshirish", call("POST", f"/orders/{ids[0]}/complete", DRIVER, {"driver_id": driver_id})[0] == 200)
    tekshir("Takroriy topshirish rad etiladi", call("POST", f"/orders/{ids[0]}/complete", DRIVER, {"driver_id": driver_id})[0] == 409)

    # --- 20 kunlik cheklov
    owner = call("GET", f"/orders/queue-status/{u1}", SERVICE)[1]
    tekshir("Navbat holati olinadi", isinstance(owner, dict) and owner.get("has_active_order") is True)

    # --- Marshrutni bekor qilish va o'sha kuni qayta yaratish
    u3 = fuqaro(30001, "Bog'ishamol", "Chinor", "1")
    call("POST", "/orders/create", SERVICE, {"user_id": u3})
    st, r2 = call("POST", "/admin/routes", ADMIN, {"driver_id": driver_id, "region": REGION, "district": DISTRICT,
                                                   "mahalla_name": "Bog'ishamol", "allocated_cylinders": 1})
    tekshir("Boshlanmagan marshrutni bekor qilish", call("POST", f"/admin/routes/{r2['id']}/cancel", ADMIN)[0] == 200)
    st, _ = call("POST", "/admin/routes", ADMIN, {"driver_id": driver_id, "region": REGION, "district": DISTRICT,
                                                  "mahalla_name": "Bog'ishamol", "allocated_cylinders": 1})
    tekshir("Bekor qilingan marshrut o'rniga o'sha kuni yangisini yaratish", st == 201)

    ok = sum(natijalar)
    print(f"\nNatija: {ok} / {len(natijalar)} tekshiruv o'tdi")
    sys.exit(0 if ok == len(natijalar) else 1)


if __name__ == "__main__":
    main()
