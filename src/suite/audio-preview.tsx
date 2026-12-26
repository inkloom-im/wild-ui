'use client';
import { useEffect, useRef, useState } from 'react';
import { Button } from '../button.js';
import { Collapsible } from '../collapsible.js';
import { Slider } from '../fields.js';
import { useLocale } from '../locale.js';

function stamp(seconds: number) {
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

/** An internal player for local audio assets, without the browser's media toolbar. */
export function AudioPreview({
  src,
  filename,
  seekLabel,
}: {
  src: string;
  filename: string;
  seekLabel?: string;
}) {
  const en = useLocale() === 'en-US';
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setPlaying(false);
    setPosition(0);
    setDuration(0);
    setFailed(false);
  }, [src]);

  const progressLabel = seekLabel ?? (en ? 'Playback position' : '播放进度');
  const volumeLabel = en ? 'Volume' : '音量';
  function playback() {
    const player = audio.current;
    if (!player) return;
    if (!player.paused) {
      player.pause();
      return;
    }
    setFailed(false);
    if (player.error) player.load();
    void player.play().catch(error => {
      if (
        audio.current === player &&
        player.getAttribute('src') === src &&
        error?.name !== 'AbortError'
      )
        setFailed(true);
    });
  }
  return (
    <div
      className="rw-audio-preview rw-pro-stack"
      role="group"
      aria-label={filename}
      style={{ inlineSize: 'min(100%, 25rem)' }}
    >
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        aria-hidden="true"
        onDurationChange={event => {
          const length = event.currentTarget.duration;
          setDuration(Number.isFinite(length) ? Math.max(0, length) : 0);
        }}
        onTimeUpdate={event => setPosition(event.currentTarget.currentTime)}
        onPlay={() => {
          setPlaying(true);
          setFailed(false);
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setFailed(true);
        }}
        onVolumeChange={event => {
          setVolume(event.currentTarget.volume);
          setMuted(event.currentTarget.muted);
        }}
      />
      <div className="rw-pro-row">
        <Button variant="secondary" onClick={playback}>
          {failed
            ? en
              ? 'Retry playback'
              : '重试试听'
            : playing
              ? en
                ? 'Pause'
                : '暂停'
              : en
                ? 'Play'
                : '试听'}
        </Button>
        <Button asChild variant="quiet">
          <a href={src} download={filename}>
            {en ? 'Download audio' : '下载音频'}
          </a>
        </Button>
      </div>
      <Slider
        label={progressLabel + ' · ' + stamp(position) + ' / ' + stamp(duration)}
        aria-label={progressLabel}
        aria-valuetext={stamp(position) + ' / ' + stamp(duration)}
        min={0}
        max={duration || 1}
        step={0.05}
        disabled={!duration || failed}
        value={Math.min(position, duration)}
        onChange={event => {
          const next = event.currentTarget.valueAsNumber;
          if (audio.current) audio.current.currentTime = next;
          setPosition(next);
        }}
      />
      <Collapsible.Root>
        <Collapsible.Trigger render={<Button variant="quiet" />}>
          {en ? 'More controls' : '更多控制'}
        </Collapsible.Trigger>
        <Collapsible.Panel keepMounted>
          <div className="rw-pro-stack">
            <Slider
              label={volumeLabel + ' · ' + Math.round(volume * 100) + '%'}
              aria-label={volumeLabel}
              aria-valuetext={Math.round(volume * 100) + '%'}
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={event => {
                const player = audio.current;
                if (player) {
                  player.volume = event.currentTarget.valueAsNumber;
                  setVolume(player.volume);
                }
              }}
            />
            <Button
              variant="outline"
              aria-pressed={muted}
              onClick={() => {
                if (audio.current) audio.current.muted = !audio.current.muted;
              }}
            >
              {en ? 'Mute' : '静音'}
            </Button>
          </div>
        </Collapsible.Panel>
      </Collapsible.Root>
      {failed && (
        <small role="status">
          {en
            ? 'Could not play this audio. Retry or download the original.'
            : '无法试听这段音频，请重试或下载原件。'}
        </small>
      )}
    </div>
  );
}
