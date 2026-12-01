
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    CalendarDays,
    MapPin,
    Route,
    Search,
} from 'lucide-react';

import { getPublishedRoutes } from '../lib/booking-api';

import type {
    PublishedRoute,
    PublicTripSearchParams,
    TripDirection,
} from '../types/booking-types';

import { LichTa } from '@lichta/core';

type BookingSearchFormProps = {
    onSearch: (params: PublicTripSearchParams) => void;
};

// Chuyển ngày hiện tại thành chuỗi YYYY-MM-DD theo múi giờ thiết bị.
function getLocalDateString(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

// Sắp xếp các điểm trên tuyến theo chiều di chuyển.
function getOrderedRoutePoints(
    route: PublishedRoute | null,
    direction: TripDirection,
) {
    const points = [...(route?.route.routePoints ?? [])];

    return points.sort((a, b) =>
        direction === 'OUTBOUND'
            ? a.sequence - b.sequence
            : b.sequence - a.sequence,
    );
}

export default function BookingSearchForm({
    onSearch,
}: BookingSearchFormProps) {
    const [routes, setRoutes] = useState<PublishedRoute[]>([]);
    const [selectedRouteId, setSelectedRouteId] = useState('');

    const [direction, setDirection] =
        useState<TripDirection>('OUTBOUND');

    const [pickupId, setPickupId] = useState('');
    const [dropoffId, setDropoffId] = useState('');

    const [date, setDate] = useState(
        () => getLocalDateString(new Date()),
    );

    // Chuyển ngày khởi hành dương lịch sang ngày âm lịch Việt Nam.
    const lunarDate = useMemo(() => {
        if (!date) return '';

        try {
            const [year, month, day] = date.split('-').map(Number);
            const lunar = LichTa.toLunar(day, month, year, 7);

            return `Âm lịch: ${lunar.day}/${lunar.month}${lunar.isLeap ? ' (nhuận)' : ''}/${lunar.year}`;
        } catch {
            return '';
        }
    }, [date]);

    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    const selectedRoute = useMemo(
        () =>
            routes.find(
                (item) => item.route.id === selectedRouteId,
            ) ?? null,
        [routes, selectedRouteId],
    );

    const orderedRoutePoints = useMemo(
        () => getOrderedRoutePoints(selectedRoute, direction),
        [selectedRoute, direction],
    );

    const pickupPoint = orderedRoutePoints.find(
        (point) => point.id === pickupId,
    );

    const dropoffOptions = useMemo(() => {
        const pickupIndex = orderedRoutePoints.findIndex(
            (point) => point.id === pickupId,
        );

        if (pickupIndex < 0) {
            return [];
        }

        return orderedRoutePoints.slice(pickupIndex + 1);
    }, [orderedRoutePoints, pickupId]);

    // Tải danh sách tuyến công khai và tự thiết lập hành trình mặc định.
    const loadRoutes = useCallback(async () => {
        setIsLoading(true);
        setError('');

        try {
            const data = await getPublishedRoutes();

            setRoutes(data);

            const firstRoute = data[0] ?? null;
            const firstRoutePoints = getOrderedRoutePoints(
                firstRoute,
                'OUTBOUND',
            );

            setSelectedRouteId(firstRoute?.route.id ?? '');
            setPickupId(firstRoutePoints[0]?.id ?? '');
            setDropoffId(firstRoutePoints[1]?.id ?? '');
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : 'Không thể tải danh sách tuyến',
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Khởi tạo danh sách tuyến khi component được hiển thị.
    useEffect(() => {
        void loadRoutes();
    }, [loadRoutes]);

    // Chọn tuyến và thiết lập lại hai điểm đón trả hợp lệ.
    function handleRouteChange(routeId: string) {
        const route =
            routes.find((item) => item.route.id === routeId) ?? null;

        const points = getOrderedRoutePoints(route, direction);

        setSelectedRouteId(routeId);
        setPickupId(points[0]?.id ?? '');
        setDropoffId(points[1]?.id ?? '');
        setError('');
    }

    // Đổi chiều di chuyển và thiết lập lại điểm đón trả.
    function handleDirectionChange(
        nextDirection: TripDirection,
    ) {
        const points = getOrderedRoutePoints(
            selectedRoute,
            nextDirection,
        );

        setDirection(nextDirection);
        setPickupId(points[0]?.id ?? '');
        setDropoffId(points[1]?.id ?? '');
        setError('');
    }

    // Chọn điểm đón và tự chọn điểm trả hợp lệ tiếp theo.
    function handlePickupChange(nextPickupId: string) {
        const pickupIndex = orderedRoutePoints.findIndex(
            (point) => point.id === nextPickupId,
        );

        const nextDropoff =
            pickupIndex >= 0
                ? orderedRoutePoints[pickupIndex + 1]
                : undefined;

        setPickupId(nextPickupId);
        setDropoffId(nextDropoff?.id ?? '');
        setError('');
    }

    // Kiểm tra dữ liệu tìm kiếm và gửi yêu cầu cho component cha.
    function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!selectedRouteId) {
            setError('Vui lòng chọn tuyến đường');
            return;
        }

        if (!pickupId || !dropoffId) {
            setError('Vui lòng chọn điểm đón và điểm trả');
            return;
        }

        if (pickupId === dropoffId) {
            setError('Điểm đón và điểm trả không được trùng nhau');
            return;
        }

        if (!date) {
            setError('Vui lòng chọn ngày khởi hành');
            return;
        }

        const today = getLocalDateString(new Date());

        if (date < today) {
            setError('Ngày khởi hành không được nằm trong quá khứ');
            return;
        }

        const pickupIndex = orderedRoutePoints.findIndex(
            (point) => point.id === pickupId,
        );

        const dropoffIndex = orderedRoutePoints.findIndex(
            (point) => point.id === dropoffId,
        );

        if (
            pickupIndex < 0 ||
            dropoffIndex <= pickupIndex
        ) {
            setError('Thứ tự điểm đón và điểm trả không hợp lệ');
            return;
        }

        setError('');

        onSearch({
            fromRoutePointId: pickupId,
            toRoutePointId: dropoffId,
            date,
            direction,
        });
    }

    return (
        <section className="mx-auto w-full min-w-0 max-w-4xl overflow-hidden rounded-3xl border border-gray-100 bg-white p-4 shadow-xl shadow-gray-900/5 sm:p-6 lg:p-8">
            {/* Tiêu đề */}
            <div className="mb-5">
                <span className="inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-red-600">
                    <span className="h-2 w-2 rounded-full bg-red-600" />
                    Đặt vé trực tuyến
                </span>

                <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">
                    Tìm chuyến xe
                </h2>

                <p className="mt-1.5 text-sm leading-6 text-gray-500">
                    Lựa chọn hành trình phù hợp với bạn.
                </p>
            </div>

            {/* Chọn chiều đi / chiều về */}
            <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-2xl bg-gray-100 p-1.5">
                <button
                    type="button"
                    onClick={() => handleDirectionChange('OUTBOUND')}
                    className={`min-h-12 rounded-xl px-3 py-3 text-sm font-bold transition-all ${
                        direction === 'OUTBOUND'
                            ? 'bg-red-600 text-white shadow-md shadow-red-600/20'
                            : 'text-gray-600 hover:bg-white'
                    }`}
                >
                    Chiều đi
                </button>

                <button
                    type="button"
                    onClick={() => handleDirectionChange('RETURN')}
                    className={`min-h-12 rounded-xl px-3 py-3 text-sm font-bold transition-all ${
                        direction === 'RETURN'
                            ? 'bg-red-600 text-white shadow-md shadow-red-600/20'
                            : 'text-gray-600 hover:bg-white'
                    }`}
                >
                    Chiều về
                </button>
            </div>

            <form onSubmit={handleSubmit} className="min-w-0 space-y-5">
                <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
                    {/* Tuyến đường */}
                    <div className="min-w-0 sm:col-span-2">
                        <label className="mb-2.5 flex items-center gap-2 text-sm font-bold text-gray-800">
                            <Route className="h-4 w-4 text-red-600" />
                            Tuyến đường
                        </label>

                        <select
                            value={selectedRouteId}
                            onChange={(event) =>
                                handleRouteChange(event.target.value)
                            }
                            disabled={isLoading || routes.length === 0}
                            className="box-border block h-14 min-w-0 w-full max-w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 text-sm font-semibold text-gray-800 outline-none transition focus:border-red-500 focus:bg-white focus:ring-4 focus:ring-red-500/10 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <option value="">
                                {isLoading
                                    ? 'Đang tải tuyến đường...'
                                    : 'Chọn tuyến đường'}
                            </option>

                            {routes.map((route) => (
                                <option
                                    key={route.route.id}
                                    value={route.route.id}
                                >
                                    {route.title || route.route.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Điểm đón */}
                    <div className="min-w-0">
                        <label className="mb-2.5 flex items-center gap-2 text-sm font-bold text-gray-800">
                            <MapPin className="h-4 w-4 text-red-600" />
                            Điểm đón
                        </label>

                        <select
                            value={pickupId}
                            onChange={(event) =>
                                handlePickupChange(event.target.value)
                            }
                            disabled={
                                !selectedRoute ||
                                orderedRoutePoints.length < 2
                            }
                            className="box-border block h-14 min-w-0 w-full max-w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 text-sm font-semibold text-gray-800 outline-none transition focus:border-red-500 focus:bg-white focus:ring-4 focus:ring-red-500/10 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <option value="">Chọn điểm đón</option>

                            {orderedRoutePoints.map((point) => (
                                <option key={point.id} value={point.id}>
                                    {point.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Điểm trả */}
                    <div className="min-w-0">
                        <label className="mb-2.5 flex items-center gap-2 text-sm font-bold text-gray-800">
                            <MapPin className="h-4 w-4 text-red-600" />
                            Điểm trả
                        </label>

                        <select
                            value={dropoffId}
                            onChange={(event) =>
                                setDropoffId(event.target.value)
                            }
                            disabled={
                                !pickupPoint ||
                                dropoffOptions.length === 0
                            }
                            className="box-border block h-14 min-w-0 w-full max-w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 text-sm font-semibold text-gray-800 outline-none transition focus:border-red-500 focus:bg-white focus:ring-4 focus:ring-red-500/10 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <option value="">Chọn điểm trả</option>

                            {dropoffOptions.map((point) => (
                                <option key={point.id} value={point.id}>
                                    {point.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Ngày khởi hành */}
                    <div className="min-w-0 sm:col-span-2">
                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                            <label className="flex items-center gap-2 text-sm font-bold text-gray-800">
                                <CalendarDays className="h-4 w-4 text-red-600" />
                                Ngày khởi hành
                            </label>

                            {lunarDate && (
                                <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">
                                    {lunarDate}
                                </span>
                            )}
                        </div>

                        <div className="min-w-0 w-full overflow-hidden rounded-2xl">
                            <input
                                type="date"
                                value={date}
                                min={getLocalDateString(new Date())}
                                onChange={(event) => {
                                    setDate(event.target.value);
                                    setError('');
                                }}
                                className="box-border block h-14 min-w-0 w-full max-w-full appearance-none rounded-2xl border border-gray-200 bg-gray-50 px-4 text-left text-sm font-semibold text-gray-800 outline-none transition focus:border-red-500 focus:bg-white focus:ring-4 focus:ring-red-500/10"
                            />
                        </div>
                    </div>
                </div>

                {/* Thông báo lỗi */}
                {error && (
                    <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3">
                        <p className="text-sm font-medium leading-6 text-red-600">
                            {error}
                        </p>

                        {routes.length === 0 && !isLoading && (
                            <button
                                type="button"
                                onClick={() => void loadRoutes()}
                                className="mt-2 text-sm font-bold text-red-700 underline underline-offset-2"
                            >
                                Tải lại tuyến
                            </button>
                        )}
                    </div>
                )}

                {/* Nút tìm chuyến */}
                <button
                    type="submit"
                    disabled={
                        isLoading ||
                        routes.length === 0 ||
                        !pickupId ||
                        !dropoffId
                    }
                    className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-red-600 px-5 py-4 text-base font-extrabold text-white shadow-lg shadow-red-600/20 transition hover:bg-red-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <Search className="h-5 w-5" />
                    Tìm chuyến xe
                </button>
            </form>

            <p className="mt-5 text-center text-xs leading-6 text-gray-400">
                Cần hỗ trợ đặt vé? Liên hệ hotline Hải Định để được tư vấn.
            </p>
        </section>
    );

}
