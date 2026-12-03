#!/usr/bin/env python3
"""Âm thanh cho cảnh không chiến 3D (tập b02, Hà Nội 12/1972), TỰ TỔNG HỢP bằng ffmpeg (không dùng file của ai,
không cần giấy phép). Bản sao mở rộng của tools/battle_sfx.py (không sửa file đó).

    python3 tools/air_sfx.py remotion/public/battle3d/audio

Tạo các file WAV 48 kHz tiền tố air_: tiếng ù nhiều động cơ B-52, gió trên cao, còi báo động xa, máy bay phản lực bay
qua, đốt sau, tên lửa phóng (gần / xa), bom nổ xa (cảm hơn nghe), nổ trên cao, súng đuôi .50, phòng ra-đa, nhiễu,
cửa khoang bom, buồng lái. Thư mục đích nằm ngoài git (remotion/public/battle3d/ trong .gitignore).
"""
import subprocess
import sys
from pathlib import Path

SR = 48000


def ff(*args):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args], check=True)


def make(out: Path):
    out.mkdir(parents=True, exist_ok=True)
    # big open-air reverb: long dark tail (sky, clouds, a city far below)
    ff("-f", "lavfi", "-i", f"anoisesrc=color=pink:amplitude=1:sample_rate={SR}:duration=4",
       "-af", "volume='exp(-1.3*t)':eval=frame,lowpass=f=1600,lowpass=f=1200,aformat=channel_layouts=mono", str(out / "_ir_air.wav"))

    def layered(name, layers, wet=0.5, dur=6, post="", ir="_ir_air.wav"):
        args, labels = [], []
        for i, (src, flt) in enumerate(layers):
            args += ["-f", "lavfi", "-i", src]
            labels.append(f"[{i}]{flt}[l{i}]")
        n = len(layers)
        args += ["-i", str(out / ir)]
        mix = "".join(f"[l{i}]" for i in range(n))
        fc = ";".join(labels) + f";{mix}amix=inputs={n}:duration=longest:normalize=0,asoftclip=type=tanh,apad=pad_dur=4[dry];[dry]asplit=2[a][b];[b][{n}]afir=dry=0:wet=1[rv];[a][rv]amix=inputs=2:duration=longest:weights=1 {wet}:normalize=0"
        fc += f",atrim=end={dur},afade=t=out:st={dur - 0.8}:d=0.8,alimiter=limit=0.97{post}"
        ff(*args, "-filter_complex", fc, str(out / name))

    # B-52 drone: eight turbojets heard from outside, a deep broadband roar with slow beating between engine pairs
    # (several close low tones), a faint turbine whine; seamless 30 s loop (fades at both ends are short)
    ff("-f", "lavfi", "-i", f"anoisesrc=color=brown:amplitude=0.7:sample_rate={SR}:duration=30",
       "-f", "lavfi", "-i", f"aevalsrc='0.22*sin(2*PI*54*t)+0.2*sin(2*PI*55.3*t)+0.16*sin(2*PI*108.4*t)+0.12*sin(2*PI*110.9*t)+0.06*sin(2*PI*163*t)':s={SR}:d=30",
       "-f", "lavfi", "-i", f"aevalsrc='0.012*sin(2*PI*2310*t)+0.008*sin(2*PI*2347*t)':s={SR}:d=30",
       "-f", "lavfi", "-i", f"anoisesrc=color=pink:amplitude=0.3:sample_rate={SR}:duration=30",
       "-filter_complex",
       "[0]lowpass=f=260,volume=1.1[a];[1]volume='0.8+0.2*sin(2*PI*0.31*t)':eval=frame[b];[3]bandpass=f=700:width_type=o:w=2,volume=0.35[c];"
       "[a][b][2][c]amix=inputs=4:normalize=0,volume='0.85+0.15*sin(2*PI*0.07*t)':eval=frame,afade=t=in:d=0.5,afade=t=out:st=29.5:d=0.5,alimiter=limit=0.9",
       str(out / "air_drone.wav"))
    # inside the cockpit: the same drone muffled through the hull, plus airflow hiss and faint radio static
    ff("-i", str(out / "air_drone.wav"),
       "-f", "lavfi", "-i", f"anoisesrc=color=pink:amplitude=0.12:sample_rate={SR}:duration=30",
       "-filter_complex", "[0]lowpass=f=180,volume=1.2[a];[1]highpass=f=1800,lowpass=f=6000,volume='0.5+0.2*sin(2*PI*0.4*t)':eval=frame[b];[a][b]amix=inputs=2:normalize=0,alimiter=limit=0.9",
       str(out / "air_cockpit.wav"))
    # wind at altitude: steady rushing air, a little brighter than the valley wind
    ff("-f", "lavfi", "-i", f"anoisesrc=color=pink:amplitude=0.4:sample_rate={SR}:duration=30",
       "-af", "bandpass=f=550:width_type=o:w=2.5,volume='0.7+0.3*sin(2*PI*0.11*t)+0.1*sin(2*PI*0.37*t)':eval=frame,afade=t=in:d=0.5,afade=t=out:st=29.5:d=0.5",
       str(out / "air_wind.wav"))
    # air-raid siren far across the city: a slow wail (rise 4 s, hold, fall), two sirens slightly detuned, heavy reverb
    ff("-f", "lavfi", "-i", f"aevalsrc='0.25*sin(2*PI*(180+300*min(1,t/4)-260*max(0,(t-8)/6))*t)+0.12*sin(2*PI*2*(180+300*min(1,t/4)-260*max(0,(t-8)/6))*t)':s={SR}:d=14",
       "-f", "lavfi", "-i", f"aevalsrc='0.2*sin(2*PI*(176+290*min(1,(t-0.6)/4)-250*max(0,(t-8.4)/6))*t)':s={SR}:d=14",
       "-i", str(out / "_ir_air.wav"),
       "-filter_complex",
       "[0][1]amix=inputs=2:normalize=0,lowpass=f=1400,highpass=f=120,volume='min(1,t/1.5)*min(1,(14-t)/1.5)':eval=frame,apad=pad_dur=4[d];[d]asplit=2[x][y];[y][2]afir=dry=0:wet=1[r];[x][r]amix=inputs=2:weights=0.5 1.2:normalize=0,atrim=end=16,afade=t=out:st=14.5:d=1.5,alimiter=limit=0.9",
       str(out / "air_siren.wav"))
    # jet fly-by: broadband roar sweeping up then down (doppler), peaks at 2.2 s
    ff("-f", "lavfi", "-i", f"anoisesrc=color=pink:amplitude=0.9:sample_rate={SR}:duration=5",
       "-f", "lavfi", "-i", f"aevalsrc='0.25*sin(2*PI*(900-260*tanh((t-2.2)*2))*t)':s={SR}:d=5",
       "-filter_complex",
       "[0]lowpass=f=2600,highpass=f=80,volume='exp(-pow((t-2.2)/0.8,2))':eval=frame[a];[1]volume='0.5*exp(-pow((t-2.1)/0.6,2))':eval=frame[b];[a][b]amix=inputs=2:normalize=0,alimiter=limit=0.95",
       str(out / "air_jetpass.wav"))
    # afterburner take-off: lit with a thump, then a ragged crackling roar that rises and moves away
    layered("air_ab.wav", [
        (f"anoisesrc=color=brown:amplitude=1:sample_rate={SR}:duration=6", "lowpass=f=500,volume='min(1,t*3)*(1-0.5*max(0,(t-3.5)/2.5))':eval=frame,volume=1.3"),
        (f"anoisesrc=color=white:amplitude=1:sample_rate={SR}:duration=6", "bandpass=f=1800:width_type=o:w=3,volume='min(1,t*2)*(0.5+0.5*abs(sin(2*PI*13*t)))*(1-0.6*max(0,(t-3)/3))':eval=frame,volume=0.35"),
        (f"aevalsrc='sin(2*PI*(46*t))*exp(-3*t)':s={SR}:d=2", "volume=1.0"),
    ], wet=0.4, dur=6.5)
    # SA-2 launch, close: ignition bang, booster roar with crackle, dust hiss, fading as it climbs away
    layered("air_sam.wav", [
        (f"anoisesrc=color=white:amplitude=1:sample_rate={SR}:duration=1", "highpass=f=700,volume='exp(-25*t)':eval=frame,volume=1.2"),
        (f"anoisesrc=color=brown:amplitude=1:sample_rate={SR}:duration=8", "lowpass=f=600,volume='min(1,t*6)*exp(-0.45*max(0,t-0.6))':eval=frame,volume=1.5"),
        (f"anoisesrc=color=white:amplitude=1:sample_rate={SR}:duration=8", "bandpass=f=2500:width_type=o:w=2,volume='min(1,t*5)*exp(-0.5*t)*(0.4+0.6*gt(random(0),0.6))':eval=frame,volume=0.4"),
        (f"aevalsrc='sin(2*PI*(38*t-3*t*t))*exp(-1.2*t)':s={SR}:d=3", "volume=1.2"),
    ], wet=0.55, dur=9)
    # the same launch from across the city: a dull rising roar, no crack
    ff("-i", str(out / "air_sam.wav"), "-af", "lowpass=f=350,lowpass=f=300,volume=0.7,aecho=0.8:0.8:900|1700:0.35|0.2,alimiter=limit=0.9", str(out / "air_sam_far.wav"))
    # bombs far away: rolling sub-bass thunder you feel more than hear (no crack), 8 s
    ff("-f", "lavfi", "-i", f"aevalsrc='0.5*sin(2*PI*(34*t))*exp(-0.5*t)*(0.6+0.4*sin(2*PI*1.7*t))+0.3*sin(2*PI*27*t)*exp(-0.35*t)':s={SR}:d=8",
       "-f", "lavfi", "-i", f"anoisesrc=color=brown:amplitude=0.9:sample_rate={SR}:duration=8",
       "-filter_complex", "[1]lowpass=f=120,lowpass=f=100,volume='min(1,t*4)*exp(-0.4*t)':eval=frame,volume=1.6[n];[0][n]amix=inputs=2:normalize=0,afade=t=in:d=0.15,afade=t=out:st=6.5:d=1.5,alimiter=limit=0.95",
       str(out / "air_rumble.wav"))
    # warhead / heavy flak burst at altitude heard from a few hundred metres: hard crack, short dark boom, long sky tail
    layered("air_burst.wav", [
        (f"anoisesrc=color=white:amplitude=1:sample_rate={SR}:duration=0.6", "highpass=f=1200,volume='exp(-55*t)':eval=frame,volume=1.1"),
        (f"aevalsrc='sin(2*PI*(80*t-20*t*t))*exp(-4*t)':s={SR}:d=1.5", "volume=1.2"),
        (f"anoisesrc=color=pink:amplitude=1:sample_rate={SR}:duration=4", "lowpass=f=700,volume='exp(-1.4*t)':eval=frame,volume=0.6"),
    ], wet=0.8, dur=5)
    # tail guns: four .50 cal, ~13 rounds/s each, interleaved: dense chatter (1.6 s burst) with a mechanical rattle
    ff("-f", "lavfi", "-i", f"aevalsrc='(random(0)-0.5)*1.6*exp(-90*mod(t,0.019))*lt(t,1.6)+0.35*sin(2*PI*140*t)*exp(-40*mod(t,0.019))*lt(t,1.6)':s={SR}:d=2.4",
       "-af", "highpass=f=90,lowpass=f=5000,aecho=0.6:0.5:60:0.25,alimiter=limit=0.95", str(out / "air_tailgun.wav"))
    # radar cabin: mains hum with harmonics, cooling fans, relay clicks
    ff("-f", "lavfi", "-i", f"aevalsrc='0.08*sin(2*PI*50*t)+0.05*sin(2*PI*100*t)+0.03*sin(2*PI*150*t)+0.02*sin(2*PI*400*t)+0.06*exp(-80*mod(t,2.3))*sin(2*PI*1200*t)':s={SR}:d=20",
       "-f", "lavfi", "-i", f"anoisesrc=color=pink:amplitude=0.15:sample_rate={SR}:duration=20",
       "-filter_complex", "[1]bandpass=f=1100:width_type=o:w=2,volume=0.6[f];[0][f]amix=inputs=2:normalize=0,afade=t=in:d=0.3,afade=t=out:st=19.5:d=0.5",
       str(out / "air_radar_room.wav"))
    # barrage jamming on the receiver: pulsing hiss and a buzzing sweep
    ff("-f", "lavfi", "-i", f"anoisesrc=color=white:amplitude=0.4:sample_rate={SR}:duration=8",
       "-f", "lavfi", "-i", f"aevalsrc='0.08*sin(2*PI*(300+200*sin(2*PI*3*t))*t)*gt(sin(2*PI*7*t),0)':s={SR}:d=8",
       "-filter_complex", "[0]bandpass=f=2400:width_type=o:w=2,volume='0.5+0.5*abs(sin(2*PI*2.3*t))':eval=frame[a];[a][1]amix=inputs=2:normalize=0,afade=t=in:d=0.2,afade=t=out:st=7.5:d=0.5",
       str(out / "air_jam.wav"))
    # bomb-bay doors: hydraulic whine (rising), a deep clunk at full open; then the racks: dry clacks, ~13/s
    ff("-f", "lavfi", "-i", f"aevalsrc='0.12*sin(2*PI*(380+220*min(1,t/1.2))*t)*lt(t,1.3)+0.6*sin(2*PI*60*t)*exp(-12*max(0,t-1.3))*gt(t,1.3)':s={SR}:d=3",
       "-af", "lowpass=f=2500,afade=t=in:d=0.1,alimiter=limit=0.9", str(out / "air_bay.wav"))
    ff("-f", "lavfi", "-i", f"aevalsrc='0.5*(random(0)-0.5)*exp(-160*mod(t,0.075))+0.25*sin(2*PI*220*t)*exp(-90*mod(t,0.075))':s={SR}:d=8",
       "-af", "bandpass=f=900:width_type=o:w=2.5,afade=t=out:st=7:d=1,alimiter=limit=0.9", str(out / "air_racks.wav"))
    # radar-warning-style signal in the cockpit (synthetic, generic): a fast high chirp train, then a steady pulsed tone (lock)
    ff("-f", "lavfi", "-i", f"aevalsrc='0.25*sin(2*PI*(2600+900*mod(t*6,1))*t)*lt(mod(t,0.166),0.09)*lt(t,1.6)+0.22*sin(2*PI*3100*t)*lt(mod(t,0.25),0.16)*gte(t,1.6)':s={SR}:d=4",
       "-af", "bandpass=f=2900:width_type=o:w=1.5,afade=t=in:d=0.02,afade=t=out:st=3.7:d=0.3,alimiter=limit=0.9", str(out / "air_rwr.wav"))
    # street loudspeaker alert (tone only, no words): two-note horn, distorted, far across the roofs
    ff("-f", "lavfi", "-i", f"aevalsrc='0.4*sin(2*PI*(lt(mod(t,1.2),0.6)*660+gte(mod(t,1.2),0.6)*520)*t)':s={SR}:d=7",
       "-i", str(out / "_ir_air.wav"),
       "-filter_complex", "[0]asoftclip=type=hard,bandpass=f=900:width_type=o:w=1.4,afade=t=in:d=0.2,afade=t=out:st=6.4:d=0.6,apad=pad_dur=3[d];[d]asplit=2[a][b];[b][1]afir=dry=0:wet=1[r];[a][r]amix=inputs=2:weights=0.6 1:normalize=0,atrim=end=9,afade=t=out:st=8:d=1,alimiter=limit=0.9",
       str(out / "air_speaker.wav"))
    # level the quiet ones (dB), so cue volumes in sound.tsx stay ≤ 1
    for name, db in {"air_tailgun.wav": 10, "air_racks.wav": 12, "air_wind.wav": 8, "air_radar_room.wav": 6, "air_jetpass.wav": 6, "air_jam.wav": 3}.items():
        tmp = out / ("_tmp_" + name)
        ff("-i", str(out / name), "-af", f"volume={db}dB,alimiter=limit=0.97", str(tmp))
        tmp.replace(out / name)
    print("Air SFX in", out)


if __name__ == "__main__":
    make(Path(sys.argv[1] if len(sys.argv) > 1 else "remotion/public/battle3d/audio"))
