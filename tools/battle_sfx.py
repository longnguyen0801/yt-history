#!/usr/bin/env python3
"""Hiệu ứng âm thanh cho loạt trận đánh 3D, TỰ TỔNG HỢP bằng ffmpeg (không dùng file của ai, không cần giấy phép).

    python3 tools/battle_sfx.py remotion/public/battle3d/audio

Tạo các file WAV 48 kHz: không khí rừng, gió thung lũng, động cơ máy bay vận tải, pháo bắn gần / xa,
tiếng "tích" khi ghim hiện trên bản đồ, tiếng vút chuyển cảnh, tiếng gỗ kẽo kẹt (xe thồ, dây kéo).
Thư mục đích nằm ngoài git (remotion/public/battle3d/ trong .gitignore).
"""
import subprocess
import sys
from pathlib import Path

SR = 48000


def ff(*args):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args], check=True)


def make(out: Path):
    out.mkdir(parents=True, exist_ok=True)
    # Forest: brown noise bed + filtered "insects" + a few bird chirps
    ff("-f", "lavfi", "-i", f"anoisesrc=color=brown:amplitude=0.25:sample_rate={SR}:duration=30",
       "-f", "lavfi", "-i", f"anoisesrc=color=white:amplitude=0.05:sample_rate={SR}:duration=30",
       "-f", "lavfi", "-i", f"aevalsrc='0.06*sin(2*PI*(2600+900*sin(2*PI*7*t))*t)*lt(mod(t,4.3),0.18)*gt(mod(t,4.3),0.02)+0.05*sin(2*PI*(3400+600*sin(2*PI*11*t))*t)*lt(mod(t+1.7,6.1),0.12)':s={SR}:d=30",
       "-filter_complex",
       "[0]lowpass=f=500,volume=0.8[a];[1]bandpass=f=5200:width_type=h:w=1800,volume='0.6+0.4*sin(2*PI*0.7*t)':eval=frame[b];[a][b][2]amix=inputs=3:normalize=0,afade=t=in:d=1,afade=t=out:st=29:d=1",
       str(out / "amb_forest.wav"))
    # Valley wind: pink noise, low-passed, slow swells
    ff("-f", "lavfi", "-i", f"anoisesrc=color=pink:amplitude=0.35:sample_rate={SR}:duration=30",
       "-af", "lowpass=f=700,highpass=f=60,volume='0.55+0.45*sin(2*PI*0.09*t)':eval=frame,afade=t=in:d=1.5,afade=t=out:st=28.5:d=1.5",
       str(out / "amb_wind.wav"))
    # Transport aircraft pass: twin radial engines (beating harmonics), swells in and out over 10 s
    ff("-f", "lavfi", "-i",
       f"aevalsrc='(0.35*sin(2*PI*86*t)+0.25*sin(2*PI*172.6*t)+0.18*sin(2*PI*259*t)+0.12*sin(2*PI*89*t)+0.08*sin(2*PI*345*t))*(0.6+0.4*sin(2*PI*14*t))':s={SR}:d=10",
       "-f", "lavfi", "-i", f"anoisesrc=color=brown:amplitude=0.3:sample_rate={SR}:duration=10",
       "-filter_complex",
       "[0][1]amix=inputs=2:normalize=0,lowpass=f=1400,volume='exp(-pow((t-4.5)/2.6,2))':eval=frame,volume=0.9",
       str(out / "plane_pass.wav"))
    # Outdoor reverb: impulse response of a hill valley (2.8 s noise tail, darker as it decays), used by afir
    ff("-f", "lavfi", "-i", f"anoisesrc=color=pink:amplitude=1:sample_rate={SR}:duration=2.8",
       "-af", "volume='exp(-2.2*t)':eval=frame,lowpass=f=2200,lowpass=f=1800,aformat=channel_layouts=mono", str(out / "_ir_valley.wav"))

    def layered(name, layers, wet=0.45, echoes="", dur=6, post=""):
        """mix `layers` (lavfi sources with their own filters), add valley reverb and optional discrete echoes off the hills"""
        args, labels = [], []
        for i, (src, flt) in enumerate(layers):
            args += ["-f", "lavfi", "-i", src]
            labels.append(f"[{i}]{flt}[l{i}]")
        n = len(layers)
        args += ["-i", str(out / "_ir_valley.wav")]
        mix = "".join(f"[l{i}]" for i in range(n))
        fc = ";".join(labels) + f";{mix}amix=inputs={n}:duration=longest:normalize=0,asoftclip=type=tanh,apad=pad_dur=3[dry];[dry]asplit=2[a][b];[b][{n}]afir=dry=0:wet=1[rv];[a][rv]amix=inputs=2:duration=longest:weights=1 {wet}:normalize=0"
        if echoes:
            # hill echoes return only the LOW rumble, smeared: echoing the full signal repeated the sharp crack
            # as two small "clicks" after each shot (owner: sounded like a shotgun)
            fc += f",asplit=2[m1][m2];[m2]lowpass=f=180,lowpass=f=160,aecho=0.8:0.9:{echoes},volume=0.9[e];[m1][e]amix=inputs=2:duration=longest:normalize=0"
        fc += f",atrim=end={dur},afade=t=out:st={dur - 0.6}:d=0.6,alimiter=limit=0.97{post}"
        ff(*args, "-filter_complex", fc, str(out / name))

    # 105 mm gun, close: muzzle crack, chest thump (pitch falling), body roar, valley reverb and two echoes off the hills
    layered("gun_close.wav", [
        (f"anoisesrc=color=white:amplitude=1:sample_rate={SR}:duration=1", "highpass=f=1200,volume='exp(-90*t)':eval=frame,volume=1.4"),
        (f"aevalsrc='sin(2*PI*(95*t-30*t*t))*exp(-5*t)':s={SR}:d=2", "volume=1.3"),
        (f"anoisesrc=color=brown:amplitude=1:sample_rate={SR}:duration=3", "lowpass=f=420,volume='exp(-2.4*t)':eval=frame,volume=1.1"),
        (f"anoisesrc=color=pink:amplitude=1:sample_rate={SR}:duration=2", "bandpass=f=900:width_type=o:w=2,volume='exp(-6*t)':eval=frame,volume=0.6"),
    ], wet=0.55, echoes="900|1700:0.45|0.25", dur=6)
    # the same gun heard from far away: no crack, dark, more room
    ff("-i", str(out / "gun_close.wav"), "-af", "lowpass=f=300,lowpass=f=260,volume=0.55,aecho=0.8:0.8:700|1500:0.45|0.3,alimiter=limit=0.9", str(out / "gun_far.wav"))
    # 250 kg bomb: crack, huge sub drop, long roar, rolling thunder, earth raining down, reverb
    layered("blast_big.wav", [
        (f"anoisesrc=color=white:amplitude=1:sample_rate={SR}:duration=1", "highpass=f=900,volume='exp(-60*t)':eval=frame,volume=1.5"),
        (f"aevalsrc='sin(2*PI*(70*t-14*t*t))*exp(-1.8*t)':s={SR}:d=4", "volume=1.6"),
        (f"anoisesrc=color=brown:amplitude=1:sample_rate={SR}:duration=6", "lowpass=f=300,volume='exp(-0.9*t)':eval=frame,volume=1.3"),
        (f"anoisesrc=color=pink:amplitude=1:sample_rate={SR}:duration=6", "lowpass=f=1400,volume='(exp(-1.6*t))*(0.6+0.4*sin(2*PI*3*t))':eval=frame,volume=0.7"),
        (f"aevalsrc='gt(random(0),0.9985)*(random(1)-0.5)*4*between(t,0.6,3.5)*(1-(t-0.6)/2.9)':s={SR}:d=4", "highpass=f=300,lowpass=f=3500,volume=0.9"),
    ], wet=0.6, echoes="1100|2100:0.3|0.15", dur=7.5)
    # rifle: sharp supersonic crack + short report + small room
    layered("rifle.wav", [
        (f"anoisesrc=color=white:amplitude=1:sample_rate={SR}:duration=0.5", "highpass=f=2000,volume='exp(-160*t)':eval=frame,volume=1.3"),
        (f"aevalsrc='sin(2*PI*(180*t-60*t*t))*exp(-22*t)':s={SR}:d=0.6", "volume=0.9"),
        (f"anoisesrc=color=brown:amplitude=1:sample_rate={SR}:duration=0.8", "lowpass=f=900,volume='exp(-12*t)':eval=frame,volume=0.8"),
    ], wet=0.35, echoes="", dur=1.6)
    # bomb whistle: falling pitch with air noise, getting louder as it comes down
    ff("-f", "lavfi", "-i", f"aevalsrc='0.22*sin(2*PI*(1900*t-520*t*t))*min(1,t*2)*(0.4+0.6*t/1.35)':s={SR}:d=1.35",
       "-f", "lavfi", "-i", f"anoisesrc=color=pink:amplitude=0.25:sample_rate={SR}:duration=1.35",
       "-filter_complex", "[1]bandpass=f=1600:width_type=o:w=1,volume='t/1.35':eval=frame[n];[0][n]amix=inputs=2:normalize=0,afade=t=in:d=0.2", str(out / "whistle.wav"))
    # Map pin tick (soft wooden click) and whoosh
    ff("-f", "lavfi", "-i", f"aevalsrc='0.5*sin(2*PI*1800*t)*exp(-60*t)+0.4*sin(2*PI*900*t)*exp(-40*t)':s={SR}:d=0.25", str(out / "tick.wav"))
    ff("-f", "lavfi", "-i", f"anoisesrc=color=pink:amplitude=0.6:sample_rate={SR}:duration=1.6",
       "-af", "bandpass=f=900:width_type=o:w=2,volume='sin(PI*t/1.6)^2':eval=frame,volume=0.7", str(out / "whoosh.wav"))
    # Slow low drone hit for the map's siege steps
    ff("-f", "lavfi", "-i", f"aevalsrc='0.5*sin(2*PI*41*t)*exp(-1.6*t)+0.25*sin(2*PI*82*t)*exp(-2.2*t)':s={SR}:d=3", str(out / "hit.wav"))
    # Creak (bicycle loads / rope): short filtered noise grains
    ff("-f", "lavfi", "-i", f"aevalsrc='0.3*sin(2*PI*(380+120*sin(2*PI*3*t))*t)*lt(mod(t,1.3),0.25)*(1-mod(t,1.3)/0.25)':s={SR}:d=12",
       "-af", "bandpass=f=500:width_type=o:w=1.5,volume=0.8", str(out / "creak.wav"))
    # Diving fighter: engine rising in pitch and level
    ff("-f", "lavfi", "-i", f"aevalsrc='(0.4*sin(2*PI*(110+25*t)*t)+0.25*sin(2*PI*(220+50*t)*t)+0.12*sin(2*PI*(330+75*t)*t))*(0.7+0.3*sin(2*PI*20*t))':s={SR}:d=7",
       "-af", "lowpass=f=1800,volume='exp(-pow((t-3.2)/1.8,2))':eval=frame,volume=0.9", str(out / "dive.wav"))
    # --- 4-layer beds (competitor study, 2/12/2026): far battle rumble, rain, night insects, footsteps, flak, room tone ---
    # far battle: distant guns as a continuous low rumble with irregular swells (never silent under a battle scene)
    ff("-f", "lavfi", "-i", f"anoisesrc=color=brown:amplitude=0.6:sample_rate={SR}:duration=30",
       "-f", "lavfi", "-i", f"aevalsrc='0.5*sin(2*PI*38*t)*exp(-2*mod(t,2.7))+0.4*sin(2*PI*45*t)*exp(-2.5*mod(t+1.1,3.9))+0.3*sin(2*PI*33*t)*exp(-3*mod(t+0.4,5.3))':s={SR}:d=30",
       "-filter_complex", "[0]lowpass=f=160,lowpass=f=140,volume='0.5+0.5*abs(sin(2*PI*0.13*t))':eval=frame[a];[a][1]amix=inputs=2:normalize=0,afade=t=in:d=1,afade=t=out:st=29:d=1,alimiter=limit=0.9",
       str(out / "far_battle.wav"))
    # rain: hiss + dense droplet ticks + low patter
    ff("-f", "lavfi", "-i", f"anoisesrc=color=pink:amplitude=0.5:sample_rate={SR}:duration=30",
       "-f", "lavfi", "-i", f"aevalsrc='gt(random(0),0.996)*(random(1)-0.5)*1.2':s={SR}:d=30",
       "-filter_complex", "[0]highpass=f=900,lowpass=f=7000,volume=0.6[h];[1]bandpass=f=3000:width_type=o:w=2,volume=0.8[d];[h][d]amix=inputs=2:normalize=0,volume='0.85+0.15*sin(2*PI*0.2*t)':eval=frame,afade=t=in:d=1,afade=t=out:st=29:d=1",
       str(out / "amb_rain.wav"))
    # night: crickets (pulsed high tone) over a dark bed
    ff("-f", "lavfi", "-i", f"aevalsrc='0.05*sin(2*PI*4300*t)*gt(sin(2*PI*28*t),0.3)*gt(sin(2*PI*0.9*t),-0.2)+0.04*sin(2*PI*5100*t)*gt(sin(2*PI*33*t),0.4)*gt(sin(2*PI*0.7*t+1),0)':s={SR}:d=30",
       "-f", "lavfi", "-i", f"anoisesrc=color=brown:amplitude=0.2:sample_rate={SR}:duration=30",
       "-filter_complex", "[1]lowpass=f=300[b];[0][b]amix=inputs=2:normalize=0,afade=t=in:d=1,afade=t=out:st=29:d=1",
       str(out / "amb_night.wav"))
    # footsteps on dirt: soft thuds with grit, about 1.7 steps per second
    ff("-f", "lavfi", "-i", f"aevalsrc='(random(0)-0.5)*exp(-38*mod(t,0.58))*0.9+0.6*sin(2*PI*70*t)*exp(-30*mod(t,0.58))':s={SR}:d=12",
       "-af", "lowpass=f=1800,highpass=f=50,volume=0.7", str(out / "steps.wav"))
    # flak burst high up: sharp crack, short dark boom, long thin tail
    layered("flak.wav", [
        (f"anoisesrc=color=white:amplitude=1:sample_rate={SR}:duration=0.6", "highpass=f=1500,volume='exp(-70*t)':eval=frame,volume=1.0"),
        (f"aevalsrc='sin(2*PI*(120*t-40*t*t))*exp(-8*t)':s={SR}:d=1", "volume=0.9"),
        (f"anoisesrc=color=pink:amplitude=1:sample_rate={SR}:duration=3", "lowpass=f=900,volume='exp(-2.5*t)':eval=frame,volume=0.5"),
    ], wet=0.7, echoes="", dur=3.5)
    # dugout room tone: low hum, faint creaks; field telephone ring (two-tone bell)
    ff("-f", "lavfi", "-i", f"anoisesrc=color=brown:amplitude=0.25:sample_rate={SR}:duration=20",
       "-af", "lowpass=f=220,volume=0.7,afade=t=in:d=1,afade=t=out:st=19:d=1", str(out / "amb_room.wav"))
    ff("-f", "lavfi", "-i", f"aevalsrc='0.3*(sin(2*PI*1100*t)+sin(2*PI*1500*t))*gt(sin(2*PI*20*t),0)*lt(mod(t,1.6),0.9)':s={SR}:d=3.2",
       "-af", "bandpass=f=1300:width_type=o:w=1.5,volume=0.6", str(out / "phone.wav"))
    print("SFX in", out)


if __name__ == "__main__":
    make(Path(sys.argv[1] if len(sys.argv) > 1 else "remotion/public/battle3d/audio"))
