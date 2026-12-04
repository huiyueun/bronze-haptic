"""Prepare interaction clips from the user-supplied professor recordings.

Run: python3 scripts/prepare-professor-audio.py [directory of original MP3s]
Originals are preserved outside the deployment; no pitch or EQ processing.
"""
from pathlib import Path
import array
import hashlib
import json
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
LIBRARY = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / 'audio-library/교수님-청동방울'
OUT = ROOT / 'docs/audio'
CLIPS = {
    'paljuryeong': [('팔주령 (2).mp3', 2.34, .85), ('팔주령 (3).mp3', 7.60, .85), ('팔주령 (2).mp3', 9.64, .85)],
    'ssangduryeong': [('쌍두령.mp3', 3.41, .70), ('쌍두령2.mp3', 3.63, .70), ('쌍두령2.mp3', 7.63, .70)],
    'johap-ssangduryeong': [('조합식쌍두령.mp3', 3.74, .85), ('조합식쌍두령2.mp3', 4.22, .85), ('조합식쌍두령.mp3', 7.11, .85)],
    'ganduryeong': [('간두령.mp3', 1.65, 1.0), ('간두령.mp3', 4.27, 1.0), ('간두령.mp3', 8.41, 1.0)],
}


def ffmpeg(*args):
    subprocess.run(['ffmpeg', '-y', '-v', 'error', *map(str, args)], check=True)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    report = {'provider': '조준동 교수 직접 녹음 · 사용자 제공',
              'received': '2026-12-04',
              'rights': '이 프로젝트에 적용하도록 제공된 자료. 별도 공개 재사용 라이선스는 확인되지 않음.',
              'scope': '녹음 대상이 원유물인지 복제품인지는 제공 자료에 명시되지 않음.',
              'processing': '원본 보존. MP3 디코딩, 구간 발췌, 모노 44.1 kHz PCM, 최대 2배 피크 보정, 시작 6ms/끝 120ms 페이드. 음높이·EQ 변경 없음.',
              'clips': []}
    with tempfile.TemporaryDirectory() as temp:
        decoded = {}
        for kind, clips in CLIPS.items():
            for n, (name, start, duration) in enumerate(clips):
                source = LIBRARY / name
                if name not in decoded:
                    decoded[name] = Path(temp) / f'{len(decoded)}.wav'
                    # The supplied MP3s contain malformed header packets; decode once
                    # to PCM so clip boundaries are stable despite source seeking errors.
                    ffmpeg('-i', source, '-ac', 1, '-ar', 44100, '-c:a', 'pcm_s16le', decoded[name])
                raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-ss', str(start), '-i', str(decoded[name]), '-t', str(duration), '-f', 'f32le', '-'])
                samples = array.array('f', raw)
                peak = max(map(abs, samples))
                gain = min(2.0, .65 / max(peak, .001))
                target = f'professor-{kind}-{n}.wav'
                ffmpeg('-ss', start, '-i', decoded[name], '-t', duration, '-af',
                       f'volume={gain},afade=t=in:d=0.006,afade=t=out:st={duration-.12}:d=0.12',
                       '-c:a', 'pcm_s16le', OUT / target)
                report['clips'].append({'type': kind, 'source': name, 'sha256': hashlib.sha256(source.read_bytes()).hexdigest(),
                                        'start': start, 'duration': duration, 'gain': gain, 'file': target})
        sequence = next(LIBRARY.glob('팔주령-*.mp3'))
        ffmpeg('-i', sequence, '-ac', 1, '-ar', 44100, '-c:a', 'libmp3lame', '-b:a', '128k', OUT / 'professor-sequence.mp3')
        report['sequence'] = {'source': sequence.name, 'sha256': hashlib.sha256(sequence.read_bytes()).hexdigest(),
                              'file': 'professor-sequence.mp3', 'processing': '전체 길이 유지 · 호환성을 위한 MP3 재인코딩'}
    (OUT / 'professor-provenance.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print('Prepared 12 professor clips and the full sequence.')


if __name__ == '__main__':
    main()
