interface ReviewTimestampProps {
  timestamp: string;
  localTimestamp?: string | null;
  timeZone?: string | null;
}

export function ReviewTimestamp({ timestamp, localTimestamp, timeZone }: ReviewTimestampProps) {
  if (!localTimestamp || !timeZone || !Number.isFinite(Date.parse(localTimestamp))) return <>{timestamp}</>;

  try {
    const label = new Intl.DateTimeFormat(undefined, {
      timeZone,
      timeZoneName: 'shortOffset',
      year: 'numeric', month: 'short', day: 'numeric',
      hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true,
    }).format(new Date(localTimestamp));
    return <time dateTime={localTimestamp} title={timestamp}>{label}</time>;
  } catch (error) {
    // The saved ISO value still carries the local clock time and its offset.
    if (!(error instanceof RangeError)) throw error;
    return <time dateTime={localTimestamp} title={timestamp}>{localTimestamp}</time>;
  }
}
