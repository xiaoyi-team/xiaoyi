import { createBrowserRouter, Link, Navigate } from "react-router";
import { lazy, Suspense } from "react";
import LazySceneLoading from "./LazySceneLoading";

import { AdminEntry } from "../features/admin/AdminEntry";
import HomePage from "../pages/HomePage";
import LoginPage from "../pages/Login";
import WishBoxPage from "../pages/WishBoxPage";
import Home from "../pages/Home";
import HomeEntrance from "../features/opening/HomeEntrance";
import GasStationList from "../GasStationList";
import BarPage from "../pages/BarPage";
import PolicyPage from "../pages/PolicyPage";

const CandyPage = lazy(() => import("../pages/CandyPage"));
const SchoolVotePage = lazy(() => import("../pages/vote/SchoolVotePage"));
const XiaoYiPage = lazy(() => import("../pages/XiaoYiPage"));
const DrawDiagnostics = lazy(() => import("../pages/drawDiagnostics/DrawDiagnostics"));

function SceneRouteBack() {
  return (
    <Link
      to="/home"
      data-return-feedback
      className="absolute left-4 top-4 inline-flex min-h-11 items-center rounded-md px-3 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      返回首页
    </Link>
  );
}

function SceneRouteError() {
  return (
    <main aria-labelledby="scene-route-error-title" className="relative grid min-h-dvh place-items-center bg-black px-6 py-16 text-white">
      <SceneRouteBack />
      <div className="max-w-md text-center">
        <div role="alert">
          <h1 id="scene-route-error-title" className="text-xl font-semibold">场景加载失败</h1>
          <p className="mt-3 text-sm text-white/80">网络异常或场景资源加载中断，请检查网络后重试。</p>
        </div>
        <button
          type="button"
          className="mt-6 inline-flex min-h-11 items-center rounded-md border border-white/40 px-4 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2"
          onClick={() => window.location.reload()}
        >
          重新加载
        </button>
      </div>
    </main>
  );
}

function TeamHomePage() {
  return (
    <HomeEntrance>
      <HomePage />
    </HomeEntrance>
  );
}

const router = createBrowserRouter([
  {
    id: "draw-animation-diagnostics",
    path: "/draw-animation-diagnostics",
    element: <Suspense fallback={null}><DrawDiagnostics /></Suspense>,
  },
  {
    path: "/admin/*",
    element: <AdminEntry />,
    errorElement: (
      <main className="p-6">
        <h1 className="text-xl font-semibold">无法加载管理后台</h1>
        <a className="mt-4 inline-block underline" href="/admin">重新打开后台</a>
      </main>
    ),
  },
  {
    path: "/",
    element: <TeamHomePage />,
  },
  {
    path: "/home",
    element: <TeamHomePage />,
  },
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/terms",
    element: <PolicyPage kind="terms" />,
  },
  {
    path: "/privacy",
    element: <PolicyPage kind="privacy" />,
  },
  {
    path: "/pit-signal",
    element: <GasStationList />,
  },
  {
    path: "/school-vote",
    errorElement: <SceneRouteError />,
    element: (
      <LazySceneLoading key="vote" scene="vote">
        <SchoolVotePage />
      </LazySceneLoading>
    ),
  },
  {
    path: "/xiaoyi-showcase",
    errorElement: <SceneRouteError />,
    element: (
      <LazySceneLoading key="xiaoyi-showcase" scene="xiaoyi">
        <XiaoYiPage />
      </LazySceneLoading>
    ),
  },
  {
    path: "/xiaoyi",
    errorElement: <SceneRouteError />,
    element: (
      <LazySceneLoading key="xiaoyi" scene="xiaoyi">
        <XiaoYiPage />
      </LazySceneLoading>
    ),
  },
  {
    path: "/candy",
    errorElement: <SceneRouteError />,
    element: (
      <LazySceneLoading key="candy" scene="candy">
        <CandyPage />
      </LazySceneLoading>
    ),
  },
  {
    path: "/account",
    element: <Home />,
  },
  {
    path: "/wish-box",
    element: <WishBoxPage />,
  },
  {
    path: "/bar",
    element: <BarPage />,
  },
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
]);

export default router;
