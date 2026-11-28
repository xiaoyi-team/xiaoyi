import { Link } from "react-router";
import { AdminPageHeader } from "../../../shared/AdminPageHeader";

const createPath = "/admin/home-announcement/new";
const primary = "inline-flex min-h-11 items-center justify-center rounded-lg bg-[#344f7d] px-4 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4168a1]";

export default function AnnouncementHomePage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader title="首页公告" description="管理首页展示的公告内容及展示设置。" actions={<Link className={primary} to={createPath}>新建公告</Link>} />
      <section className="rounded-xl border border-[#dce3ed] bg-white p-5 sm:p-6" aria-labelledby="announcement-list-heading">
        <h2 id="announcement-list-heading" className="text-lg font-semibold text-[#263652]">公告管理</h2>
        <p className="mt-2 text-sm leading-6 text-[#536781]">公告管理列表尚未接入，当前可查看新建公告页面。</p>
        <Link className={`${primary} mt-5`} to={createPath}>新建公告</Link>
      </section>
    </div>
  );
}
