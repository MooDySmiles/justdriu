import dayjs, { type Dayjs } from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";

dayjs.extend(utc);
dayjs.extend(timezone);

/**
 * Commands are organized in Italy: dates are entered and shown in this time zone,
 * whatever the time zone of the server. The database uses the same one to compute
 * the deadline of a command (see `command_accepts_orders`).
 */
export const APP_TIME_ZONE = "Europe/Rome";

/** A moment (now when omitted) in Italian time */
export function appTime(value?: string | Date): Dayjs {
  return (value === undefined ? dayjs() : dayjs(value)).tz(APP_TIME_ZONE);
}

/** Date ("2026-12-01") and time ("13:00") typed in Italian time */
export function fromAppTime(date: string, time: string): Dayjs {
  return dayjs.tz(`${date} ${time}`, APP_TIME_ZONE);
}

/**
 * Last moment to choose dishes: the end hour on the delivery day.
 * @returns null when the command has no delivery date or no end hour
 */
export function orderDeadline(
  deliveryDatetime: string | null,
  endHour: string | null,
): Dayjs | null {
  if (!deliveryDatetime || !endHour) return null;
  return fromAppTime(
    appTime(deliveryDatetime).format("YYYY-MM-DD"),
    endHour.substring(0, 5),
  );
}
