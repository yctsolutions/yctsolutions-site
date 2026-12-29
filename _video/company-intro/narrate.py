"""Korean narration with Supertonic 3 (pip install supertonic; model licence: OpenRAIL-M). python narrate.py build/nar F1 M1"""
import sys, soundfile as sf
from supertonic import TTS
LINES = ["안녕하십니까. 와이씨티솔루션스입니다.",
 "저희는 인버터 선정부터 판넬 제작, 전기추진과 전력변환 시스템 설계까지 한 곳에서 수행합니다.",
 "부산 기장의 자체 작업장에서 직접 설계하고, 만들고, 시험합니다.",
 "도면에서 현장 시운전까지, 담당이 바뀌지 않습니다."]
t = TTS(auto_download=True)
for v in sys.argv[2:]:
    st = t.get_voice_style(voice_name=v)
    for i, x in enumerate(LINES):
        w, _ = t.synthesize(x, voice_style=st, lang="ko"); sf.write(f"{sys.argv[1]}/{v}_{i}.wav", w.squeeze(), t.sample_rate)
