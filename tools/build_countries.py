"""يولّد ملف collector/countries.json لكل دول العالم (يُشغَّل مرة واحدة فقط).
يحتاج: pip install pycountry pycountry-convert"""
import json, gettext, pycountry
from pycountry_convert import country_alpha2_to_continent_code as cont

ME = {"EG","SA","AE","QA","KW","BH","OM","YE","IQ","SY","JO","LB","PS","IL","IR","TR","CY"}
ARAB = {"EG","SA","AE","QA","KW","BH","OM","YE","IQ","SY","JO","LB","PS","LY","TN","DZ","MA","MR","SD","SO","DJ","KM"}
CONT = {"AF":"africa","EU":"europe","AS":"asia","NA":"americas","SA":"americas","OC":"oceania","AN":"other"}
# أسماء شائعة إضافية لتحسين التعرف على الدولة في العناوين
ALIASES = {
 "US":["United States","USA","U.S.","Washington","أمريكا","الولايات المتحدة","واشنطن","États-Unis","Estados Unidos"],
 "GB":["Britain","UK","U.K.","London","بريطانيا","المملكة المتحدة","لندن","Royaume-Uni","Reino Unido"],
 "RU":["Russia","Moscow","Kremlin","روسيا","موسكو","الكرملين","Russie","Rusia"],
 "IR":["Iran","Tehran","إيران","طهران"],"SY":["Syria","Damascus","سوريا","سورية","دمشق","Syrie","Siria"],
 "KR":["South Korea","Seoul","كوريا الجنوبية","سيول"],"KP":["North Korea","Pyongyang","كوريا الشمالية","بيونغ يانغ"],
 "PS":["Palestine","Gaza","West Bank","فلسطين","غزة","الضفة الغربية","Palestinian"],"IL":["Israel","إسرائيل","Israël"],
 "CN":["China","Beijing","الصين","بكين","Chine"],"TW":["Taiwan","تايوان"],"VE":["Venezuela","فنزويلا"],
 "BO":["Bolivia","بوليفيا"],"TZ":["Tanzania","تنزانيا"],"VN":["Vietnam","فيتنام"],"LA":["Laos","لاوس"],
 "MD":["Moldova","مولدوفا"],"CD":["DR Congo","Congo-Kinshasa","الكونغو الديمقراطية"],"CI":["Ivory Coast","Côte d'Ivoire","ساحل العاج"],
 "EG":["Egypt","Cairo","مصر","القاهرة","Égypte","Egipto"],"SA":["Saudi","Riyadh","السعودية","الرياض"],
 "AE":["UAE","Emirates","الإمارات","أبوظبي","دبي"],"TR":["Turkey","Türkiye","Ankara","تركيا","أنقرة"],
 "UA":["Ukraine","Kyiv","Kiev","أوكرانيا","كييف"],"SD":["Sudan","Khartoum","السودان","الخرطوم"],
 "LY":["Libya","ليبيا","Tripoli","طرابلس"],"LB":["Lebanon","Beirut","لبنان","بيروت"],"YE":["Yemen","اليمن","صنعاء"],
 "IQ":["Iraq","Baghdad","العراق","بغداد"],"JO":["Jordan","Amman","الأردن"],"MA":["Morocco","Rabat","المغرب","الرباط"],
 "DZ":["Algeria","الجزائر"],"TN":["Tunisia","تونس"],"QA":["Qatar","Doha","قطر","الدوحة"],"KW":["Kuwait","الكويت"],
 "IN":["India","New Delhi","الهند","نيودلهي"],"PK":["Pakistan","باكستان","Islamabad"],"FR":["France","Paris","فرنسا","باريس"],
 "DE":["Germany","Berlin","ألمانيا","برلين","Allemagne","Alemania"],"JP":["Japan","Tokyo","اليابان","طوكيو"],
}
def tr(lang):
    try: return gettext.translation("iso3166-1", pycountry.LOCALES_DIR, languages=[lang]).gettext
    except Exception: return lambda s: s
ar, fr, es = tr("ar"), tr("fr"), tr("es")
out = []
for c in pycountry.countries:
    a2 = c.alpha_2
    try: k = CONT.get(cont(a2), "other")
    except Exception: k = "other"
    if a2 in ME: k = "middle_east"
    en = getattr(c, "common_name", None) or c.name
    names = {en, c.name, ar(c.name), fr(c.name), es(c.name)} | set(ALIASES.get(a2, []))
    out.append({"code": a2, "numeric": c.numeric, "en": en, "ar": ar(c.name), "continent": k,
                "arab": a2 in ARAB, "names": sorted(n for n in names if len(n) > 2)})
json.dump(out, open("collector/countries.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(out), "countries")
