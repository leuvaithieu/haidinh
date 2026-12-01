
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';

import { apiFetch } from '@/lib/api';
import CustomerForm from '../components/CustomerForm';

type CustomerStatistics = {
    totalBookings: number;
    confirmedBookings: number;
    completedTrips: number;
    cancelledBookings: number;
    expiredBookings: number;
    confirmedBookingAmount: number;
    totalPaidAmount: number;
    outstandingAmount: number;
};

type CustomerBooking = {
    id: string;
    bookingCode: string;
    status: string;
    paymentStatus: string;
    totalAmount: number;
    paidAmount: number;
    createdAt: string;
    tripId: string;
    trip: {
        status: string;
        plannedDeparture: string;
        plannedArrival?: string;
        route: {
            name: string;
        };
        vehicle?: {
            name: string;
            licensePlate: string;
        };
    };
    seats: {
        id: string;
        passengerName?: string;
        passengerPhone?: string;
        price: number;
        ticket?: {
            ticketCode: string;
            status: string;
            issuedAt?: string;
            checkedInAt?: string;
        };
        seatAllocation?: {
            tripSeat?: {
                seat?: {
                    code: string;
                    label?: string;
                };
            };
        };
        pickupTripRoutePoint?: {
            pointName: string;
            plannedTime: string;
        };
        dropoffTripRoutePoint?: {
            pointName: string;
            plannedTime: string;
        };
    }[];
};

type Customer = {
    id: string;
    fullName: string;
    phone: string;
    email?: string;
    address?: string;
    note?: string;
    isVip?: boolean;
    createdAt?: string;
    bookings: CustomerBooking[];
    statistics: CustomerStatistics;
};

export default function CustomerDetailPage() {
    const params = useParams();
    const router = useRouter();

    const customerId = params.id as string;

    const [customer, setCustomer] = useState<Customer | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [isEditOpen, setIsEditOpen] = useState(false);
    const [toast, setToast] = useState('');

    // Định dạng số tiền theo đơn vị Việt Nam đồng.
    function formatCurrency(amount: number) {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
        }).format(amount || 0);
    }

    // Định dạng ngày giờ theo múi giờ Việt Nam.
    function formatDate(date?: string) {
        if (!date) return '—';

        const value = new Date(date);

        if (Number.isNaN(value.getTime())) return '—';

        return new Intl.DateTimeFormat('vi-VN', {
            dateStyle: 'short',
            timeStyle: 'short',
            timeZone: 'Asia/Ho_Chi_Minh',
        }).format(value);
    }

    // Chuyển trạng thái booking thành nội dung tiếng Việt.
    function getBookingStatus(status: string) {
        const statuses: Record<string, string> = {
            PENDING: 'Chờ xử lý',
            PAYMENT_REVIEW: 'Chờ xác nhận thanh toán',
            CONFIRMED: 'Đã xác nhận',
            CANCELLED: 'Đã hủy',
            EXPIRED: 'Đã hết hạn',
        };

        return statuses[status] || status;
    }

    // Chuyển trạng thái thanh toán thành nội dung tiếng Việt.
    function getPaymentStatus(status: string) {
        const statuses: Record<string, string> = {
            UNPAID: 'Chưa thanh toán',
            PENDING: 'Chờ thanh toán',
            REPORTED: 'Chờ xác nhận',
            PARTIALLY_PAID: 'Thanh toán một phần',
            PAID: 'Đã thanh toán',
            FAILED: 'Thanh toán thất bại',
            REJECTED: 'Thanh toán bị từ chối',
            REFUNDED: 'Đã hoàn tiền',
        };

        return statuses[status] || status;
    }

    // Trả về màu hiển thị tương ứng với trạng thái booking.
    function getBookingStatusStyle(status: string) {
        const styles: Record<string, string> = {
            CONFIRMED: 'bg-green-50 text-green-700',
            PENDING: 'bg-amber-50 text-amber-700',
            PAYMENT_REVIEW: 'bg-orange-50 text-orange-700',
            CANCELLED: 'bg-red-50 text-red-700',
            EXPIRED: 'bg-slate-100 text-slate-600',
        };

        return styles[status] || 'bg-slate-100 text-slate-600';
    }

    // Lấy danh sách mã ghế của booking.
    function getSeatNames(booking: CustomerBooking) {
        if (!booking.seats?.length) return '—';

        return booking.seats
            .map((item) => {
                const seat = item.seatAllocation?.tripSeat?.seat;

                return seat?.code || seat?.label || null;
            })
            .filter(Boolean)
            .join(', ') || '—';
    }

    // Lấy dữ liệu hồ sơ khách hàng từ Backend.
    async function getCustomerDetail() {
        try {
            setLoading(true);
            setError('');

            const response = await apiFetch(`/customers/${customerId}`);

            if (!response.ok) {
                throw new Error('Không thể tải thông tin khách hàng.');
            }

            const data = await response.json();

            setCustomer(data);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Đã xảy ra lỗi khi tải hồ sơ khách hàng.'
            );
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (customerId) {
            getCustomerDetail();
        }
    }, [customerId]);

    if (loading) {
        return (
            <main className="p-4 sm:p-6">
                <div className="flex min-h-[300px] items-center justify-center">
                    <div className="text-sm text-slate-500">
                        Đang tải hồ sơ khách hàng...
                    </div>
                </div>
            </main>
        );
    }

    if (error || !customer) {
        return (
            <main className="p-4 sm:p-6">
                <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
                    <p className="font-medium text-red-700">
                        {error || 'Không tìm thấy khách hàng.'}
                    </p>

                    <button
                        type="button"
                        onClick={() => router.back()}
                        className="mt-4 rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-100"
                    >
                        Quay lại
                    </button>
                </div>
            </main>
        );
    }

    const statistics = customer.statistics;

    return (
        <main className="space-y-6 p-4 sm:p-6">
            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <button
                        type="button"
                        onClick={() => router.back()}
                        className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-red-600"
                    >
                        <span>←</span>
                        Quay lại danh sách
                    </button>

                    <h1 className="text-2xl font-bold text-slate-900">
                        Hồ sơ khách hàng
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        Thông tin cá nhân và lịch sử hoạt động
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => setIsEditOpen(true)}
                        className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
                    >
                        Chỉnh sửa hồ sơ
                    </button>

                    <button
                        type="button"
                        onClick={getCustomerDetail}
                        className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                        Làm mới dữ liệu
                    </button>
                </div>
            </div>

            {/* Customer information */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-2xl font-bold text-red-600">
                        {customer.fullName.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-xl font-bold text-slate-900">
                                {customer.fullName}
                            </h2>

                            {customer.isVip && (
                                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                                    VIP
                                </span>
                            )}
                        </div>

                        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <div>
                                <p className="text-xs text-slate-400">
                                    Số điện thoại
                                </p>
                                <a
                                    href={`tel:${customer.phone}`}
                                    className="mt-1 block text-sm font-medium text-blue-600 hover:underline"
                                >
                                    {customer.phone}
                                </a>
                            </div>

                            <div>
                                <p className="text-xs text-slate-400">
                                    Email
                                </p>
                                <p className="mt-1 break-all text-sm font-medium text-slate-700">
                                    {customer.email || 'Chưa cập nhật'}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-slate-400">
                                    Địa chỉ
                                </p>
                                <p className="mt-1 text-sm font-medium text-slate-700">
                                    {customer.address || 'Chưa cập nhật'}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-slate-400">
                                    Ngày tạo hồ sơ
                                </p>
                                <p className="mt-1 text-sm font-medium text-slate-700">
                                    {formatDate(customer.createdAt)}
                                </p>
                            </div>
                        </div>

                        {customer.note && (
                            <div className="mt-5 rounded-lg bg-slate-50 p-3">
                                <p className="text-xs font-medium text-slate-400">
                                    Ghi chú
                                </p>
                                <p className="mt-1 text-sm text-slate-700">
                                    {customer.note}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* Booking statistics */}
            <section>
                <div className="mb-4">
                    <h2 className="text-lg font-bold text-slate-900">
                        Thống kê hoạt động
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Tổng quan lịch sử đặt vé của khách hàng
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                        <p className="text-xs font-medium text-slate-500 sm:text-sm">
                            Tổng booking
                        </p>
                        <p className="mt-2 text-2xl font-bold text-slate-900">
                            {statistics.totalBookings}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                        <p className="text-xs font-medium text-slate-500 sm:text-sm">
                            Đã xác nhận
                        </p>
                        <p className="mt-2 text-2xl font-bold text-green-600">
                            {statistics.confirmedBookings}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                        <p className="text-xs font-medium text-slate-500 sm:text-sm">
                            Chuyến hoàn thành
                        </p>
                        <p className="mt-2 text-2xl font-bold text-blue-600">
                            {statistics.completedTrips}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                        <p className="text-xs font-medium text-slate-500 sm:text-sm">
                            Booking đã hủy
                        </p>
                        <p className="mt-2 text-2xl font-bold text-red-600">
                            {statistics.cancelledBookings}
                        </p>
                    </div>
                </div>
            </section>

            {/* Financial statistics */}
            <section>
                <div className="mb-4">
                    <h2 className="text-lg font-bold text-slate-900">
                        Thống kê tài chính
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Tổng hợp giá trị booking và các khoản thanh toán
                    </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <p className="text-sm text-slate-500">
                            Giá trị booking đã xác nhận
                        </p>
                        <p className="mt-2 text-xl font-bold text-slate-900">
                            {formatCurrency(statistics.confirmedBookingAmount)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <p className="text-sm text-slate-500">
                            Tổng tiền đã thu
                        </p>
                        <p className="mt-2 text-xl font-bold text-green-600">
                            {formatCurrency(statistics.totalPaidAmount)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <p className="text-sm text-slate-500">
                            Công nợ còn lại
                        </p>
                        <p className="mt-2 text-xl font-bold text-red-600">
                            {formatCurrency(statistics.outstandingAmount)}
                        </p>
                    </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 rounded-lg bg-slate-50 px-4 py-3 text-xs text-slate-500">
                    <span>
                        Booking hết hạn: {statistics.expiredBookings}
                    </span>
                    <span>
                        Booking đã hủy: {statistics.cancelledBookings}
                    </span>
                </div>
            </section>

            {/* Booking history */}
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 px-5 py-4">
                    <h2 className="text-lg font-bold text-slate-900">
                        Lịch sử đặt vé
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Danh sách booking của khách hàng
                    </p>
                </div>

                {customer.bookings.length === 0 ? (
                    <div className="px-5 py-12 text-center">
                        <p className="text-sm text-slate-500">
                            Khách hàng chưa có lịch sử đặt vé.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {customer.bookings.map((booking) => (
                            <div
                                key={booking.id}
                                className="p-5 transition hover:bg-slate-50"
                            >
                                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-semibold text-slate-900">
                                                Booking #{booking.bookingCode}
                                            </span>

                                            <span
                                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getBookingStatusStyle(booking.status)}`}
                                            >
                                                {getBookingStatus(booking.status)}
                                            </span>
                                        </div>

                                        <p className="mt-2 text-sm font-medium text-slate-700">
                                            {booking.trip?.route?.name || 'Chưa có thông tin tuyến'}
                                        </p>

                                        <div className="mt-2 grid gap-2 text-xs text-slate-500 sm:grid-cols-2">
                                            <p>
                                                Ngày khởi hành:{' '}
                                                {formatDate(booking.trip?.plannedDeparture)}
                                            </p>

                                            <p>
                                                Ngày đặt:{' '}
                                                {formatDate(booking.createdAt)}
                                            </p>

                                            <p>
                                                Ghế: {getSeatNames(booking)}
                                            </p>

                                            <p>
                                                Xe:{' '}
                                                {booking.trip?.vehicle?.licensePlate ||
                                                    booking.trip?.vehicle?.name ||
                                                    '—'}
                                            </p>

                                            <p>
                                                Mã vé:{' '}
                                                {booking.seats
                                                    ?.map((seat) => seat.ticket?.ticketCode)
                                                    .filter(Boolean)
                                                    .join(', ') || 'Chưa phát hành'}
                                            </p>

                                            <p>
                                                Điểm đón:{' '}
                                                {booking.seats
                                                    ?.map((seat) => seat.pickupTripRoutePoint?.pointName)
                                                    .filter(Boolean)
                                                    .join(', ') || '—'}
                                            </p>

                                            <p>
                                                Điểm trả:{' '}
                                                {booking.seats
                                                    ?.map((seat) => seat.dropoffTripRoutePoint?.pointName)
                                                    .filter(Boolean)
                                                    .join(', ') || '—'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="shrink-0 lg:min-w-[220px] lg:text-right">
                                        <p className="text-xs text-slate-400">
                                            Giá trị booking
                                        </p>

                                        <p className="mt-1 font-bold text-slate-900">
                                            {formatCurrency(booking.totalAmount)}
                                        </p>

                                        <p className="mt-2 text-xs text-slate-500">
                                            Đã thanh toán:{' '}
                                            <span className="font-semibold text-green-600">
                                                {formatCurrency(booking.paidAmount)}
                                            </span>
                                        </p>

                                        <p className="mt-2 text-xs text-slate-500">
                                            {getPaymentStatus(booking.paymentStatus)}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Modal chỉnh sửa khách hàng */}
            {isEditOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-6">
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-semibold text-slate-900">
                                    Chỉnh sửa khách hàng
                                </h2>

                                <p className="mt-1 text-sm text-slate-500">
                                    Cập nhật thông tin khách hàng
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setIsEditOpen(false)}
                                className="flex h-9 w-9 items-center justify-center rounded-lg text-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                            >
                                ×
                            </button>
                        </div>

                        <CustomerForm
                            customer={customer}
                            onSuccess={async (message) => {
                                setIsEditOpen(false);
                                await getCustomerDetail();
                                setToast(message);
                            }}
                        />
                    </div>
                </div>
            )}

            {/* Thông báo cập nhật */}
            {toast && (
                <div className="fixed bottom-5 right-5 z-[60] flex items-center gap-4 rounded-lg bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-lg">
                    {toast}

                    <button
                        type="button"
                        onClick={() => setToast('')}
                        className="text-slate-300 hover:text-white"
                    >
                        ×
                    </button>
                </div>
            )}
        </main>
    );
}
