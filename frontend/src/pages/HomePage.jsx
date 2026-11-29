import { Link } from 'react-router';

export default function HomePage() {
  return (
    <section className="py-12 text-center md:py-20">
      <h1 className="mb-3 text-2xl font-bold md:text-4xl">
        가본 곳은 빼고, 나에게 맞는 다음 여행지
      </h1>
      <p className="mb-8 text-gray-600">
        연령대와 여행 목적만 고르면 전국 여행지와 근처 맛집·숙소, 예상 비용을 알려 드려요.
      </p>
      <Link
        to="/conditions"
        className="inline-flex min-h-11 items-center rounded-lg bg-primary px-6 font-semibold text-white"
      >
        추천 받기
      </Link>
    </section>
  );
}
