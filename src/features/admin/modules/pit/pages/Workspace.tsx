import { useEffect, useRef, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  Button,
  Card,
  Form,
  Image,
  Input,
  Modal,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Upload,
} from "antd";
import { toast } from "sonner";
import { AdminPageHeader } from "../../../shared/AdminPageHeader";
import { AdminErrorState } from "../../../shared/AdminErrorState";
import { AdminLoadingState } from "../../../shared/AdminLoadingState";
import { AdminEmptyState } from "../../../shared/AdminEmptyState";
import { useAdminQueryScope } from "../../../query/useAdminQueryScope";
import {
  categories,
  statuses,
  listRecords,
  saveRecord,
  uploadEvidence,
  type RecordInput,
  type RightsRecord,
} from "../service";
import { errorMessage, useSave } from "../useWorkspace";
const base = "/admin/pit";
const entries = [
  { to: "records", label: "维权记录", text: "标题、摘要及四块详情" },
  { to: "records/new", label: "新增记录", text: "录入事件、诉求与维权文案" },
  { to: "categories", label: "分类目录", text: "六类固定分类，按分类浏览" },
  { to: "status", label: "处理状态", text: "未处理、已修改、有回应与未知" },
  { to: "images", label: "证据图片", text: "上传、预览和维护图片关联" },
];
export default function Workspace() {
  const [busy, setBusy] = useState(false);
  const scope = useAdminQueryScope();
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const [keyword, setKeyword] = useState("");
  const overview =
    location.pathname === base || location.pathname === base + "/";
  const taxonomy = location.pathname.endsWith("/categories");
  const images = location.pathname.endsWith("/images");
  const statusPage = location.pathname.endsWith("/status");
  const isNew = location.pathname.endsWith("/records/new");
  const query = useQuery({
    queryKey: scope.key("pit", "records"),
    queryFn: ({ signal }) => scope.query(signal, signal => listRecords(signal, scope.isCurrent)),
  });
  const selected = query.data?.find((record) => String(record.id) === id);
  const filtered = (query.data ?? []).filter(
    (record) =>
      (!params.get("category") ||
        String(record.category_id) === params.get("category")) &&
      (!params.get("status") ||
        (record.handling_status ?? "unknown") === params.get("status")) &&
      [
        record.title,
        record.short_title,
        record.summary,
        record.content,
        record.event_overview,
        record.problem_points,
        record.demands,
        record.rights_copy,
        record.category_name,
      ].some((text) =>
        text?.toLowerCase().includes(keyword.trim().toLowerCase()),
      ),
  );
  const update = (key: string, value?: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  };
  const title = overview
    ? "加油站"
    : taxonomy
      ? "分类目录"
      : images
        ? "证据图片"
        : statusPage
          ? "处理状态"
          : "维权记录";
  return (
    <section className="space-y-6">
      <AdminPageHeader
        title={title}
        description="维护维权事件、四块详情及处理进度。公开列表仅返回启用记录；未定义的删除、上下架操作不提供。"
        actions={
          <Link to={`${base}/records/new`}>
            <Button type="primary">新增记录</Button>
          </Link>
        }
      />
      <Space wrap>
        {entries.map((entry) => (
          <Link key={entry.to} to={`${base}/${entry.to}`}>
            <Button>{entry.label}</Button>
          </Link>
        ))}
      </Space>
      {overview && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <Statistic title="可见记录" value={query.data?.length ?? "—"} />
            </Card>
            <Card>
              <Statistic
                title="未处理"
                value={
                  query.data?.filter(
                    (record) => record.handling_status === "unhandled",
                  ).length ?? "—"
                }
              />
            </Card>
            <Card>
              <Statistic
                title="已有回应 / 修改"
                value={
                  query.data?.filter((record) =>
                    ["modified", "responded"].includes(
                      record.handling_status ?? "",
                    ),
                  ).length ?? "—"
                }
              />
            </Card>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {entries.map((entry) => (
              <Link key={entry.to} to={`${base}/${entry.to}`}>
                <Card hoverable title={entry.label}>
                  {entry.text} →
                </Card>
              </Link>
            ))}
          </div>
        </>
      )}
      {taxonomy && (
        <Card title="固定分类">
          <div className="grid gap-3 sm:grid-cols-3">
            {categories.map((name, index) => (
              <Link key={name} to={`${base}/records?category=${index + 1}`}>
                <Card size="small">
                  {index + 1} · {name}
                </Card>
              </Link>
            ))}
          </div>
        </Card>
      )}
      {statusPage && (
        <div className="grid gap-3 sm:grid-cols-4">
          {Object.entries(statuses).map(([value, label]) => (
            <Link key={value} to={`${base}/status?status=${value}`}>
              <Card>
                <Statistic
                  title={label}
                  value={
                    query.data?.filter(
                      (record) =>
                        (record.handling_status ?? "unknown") === value,
                    ).length ?? "—"
                  }
                />
              </Card>
            </Link>
          ))}
        </div>
      )}
      <Card
        title={images ? "记录关联图片" : "记录列表"}
        extra={
          <Button
            onClick={() => {
              void query.refetch();
            }}
          >
            刷新
          </Button>
        }
      >
        <div className="mb-5 flex flex-wrap gap-3">
          <Input
            aria-label="搜索维权内容"
            placeholder="搜索标题、分类及详情内容"
            value={keyword}
            maxLength={100}
            onChange={(event) => setKeyword(event.target.value)}
            allowClear
            style={{ maxWidth: 310 }}
          />
          <Select
            aria-label="分类筛选"
            placeholder="全部分类"
            allowClear
            value={params.get("category") ?? undefined}
            onChange={(value) => update("category", value)}
            style={{ minWidth: 140 }}
            options={categories.map((label, index) => ({
              label,
              value: String(index + 1),
            }))}
          />
          <Select
            aria-label="状态筛选"
            placeholder="全部状态"
            allowClear
            value={params.get("status") ?? undefined}
            onChange={(value) => update("status", value)}
            style={{ minWidth: 140 }}
            options={Object.entries(statuses).map(([value, label]) => ({
              value,
              label,
            }))}
          />
          <Button
            onClick={() => {
              setKeyword("");
              setParams({});
            }}
          >
            重置
          </Button>
        </div>
        {query.isPending ? (
          <AdminLoadingState message="正在加载维权记录…" />
        ) : query.isError ? (
          <AdminErrorState
            title="记录加载失败"
            description={errorMessage(query.error)}
            onRetry={() => {
              void query.refetch();
            }}
          />
        ) : (
          <Table<RightsRecord>
            rowKey="id"
            dataSource={filtered}
            scroll={{ x: 850 }}
            pagination={{
              pageSize: 10,
              showSizeChanger: false,
              showTotal: (total) => `共 ${total} 条`,
            }}
            locale={{
              emptyText: (
                <AdminEmptyState
                  title="暂无匹配记录"
                  description="公开接口不包含停用记录。"
                />
              ),
            }}
            columns={[
              {
                title: "标题",
                dataIndex: "title",
                render: (title, record) => (
                  <Link to={`${base}/records/${record.id}`}>{title}</Link>
                ),
              },
              { title: "简化标题", dataIndex: "short_title" },
              { title: "分类", dataIndex: "category_name" },
              {
                title: "处理状态",
                dataIndex: "handling_status",
                render: (value) => (
                  <Tag
                    color={
                      value === "modified"
                        ? "green"
                        : value === "responded"
                          ? "blue"
                          : "default"
                    }
                  >
                    {statuses[(value ?? "unknown") as keyof typeof statuses] ??
                      "未知"}
                  </Tag>
                ),
              },
              {
                title: images ? "图片预览" : "摘要",
                key: "content",
                render: (_, record) =>
                  images ? (
                    <Image.PreviewGroup>
                      {record.image_urls.map((url) => (
                        <Image
                          key={url}
                          src={url}
                          width={44}
                          height={44}
                          style={{ objectFit: "cover" }}
                          alt="证据截图"
                        />
                      ))}
                    </Image.PreviewGroup>
                  ) : (
                    record.summary
                  ),
              },
              {
                title: "更新时间",
                dataIndex: "updated_at",
                render: (value) =>
                  value
                    ? new Date(value).toLocaleString("zh-CN", {
                        timeZone: "Asia/Shanghai",
                      })
                    : "未知",
              },
              {
                title: "操作",
                key: "action",
                render: (_, record) => (
                  <Link to={`${base}/records/${record.id}`}>查看 / 编辑</Link>
                ),
              },
            ]}
          />
        )}
      </Card>
      {(isNew || id) && (
        <Modal
          open
          closable={!busy}
          maskClosable={!busy}
          keyboard={!busy}
          title={isNew ? "新增维权记录" : "编辑维权记录"}
          footer={null}
          width={880}
          onCancel={() => {
            if (!busy) navigate(`${base}/records`);
          }}
          destroyOnHidden
        >
          {!isNew && query.isPending ? (
            <AdminLoadingState />
          ) : !isNew && query.isError ? (
            <AdminErrorState
              title="无法加载记录"
              description={errorMessage(query.error)}
              onRetry={() => {
                void query.refetch();
              }}
            />
          ) : !isNew && !selected ? (
            <AdminEmptyState
              title="未找到记录"
              description="记录可能不存在或已停用；列表接口不返回停用内容。"
            />
          ) : (
            <RecordEditor
              key={id ?? "new"}
              record={selected}
              onBusy={setBusy}
              onDone={() => {
                setBusy(false);
                navigate(`${base}/records`);
              }}
            />
          )}
        </Modal>
      )}
    </section>
  );
}

function RecordEditor({
  record,
  onDone,
  onBusy,
}: {
  record?: RightsRecord;
  onDone: () => void;
  onBusy: (busy: boolean) => void;
}) {
  const [form] = Form.useForm<RecordInput>();
  const save = useSave("records", saveRecord, onDone);
  const scope = useAdminQueryScope();
  const uploads = useRef(new Set<AbortController>());
  const [uploading, setUploading] = useState(false);
  useEffect(() => {
    const controllers = uploads.current;
    return () => {
      for (const controller of controllers) controller.abort();
    };
  }, []);
  const imageUrls = Form.useWatch("image_urls", form) ?? [];
  async function upload(file: File) {
    const controller = new AbortController();
    uploads.current.add(controller);
    setUploading(true);
    try {
      const url = await scope.query(controller.signal, (signal) =>
        uploadEvidence(file, signal, scope.isCurrent),
      );
      if (!scope.isCurrent()) return;
      const current: string[] = form.getFieldValue("image_urls") ?? [];
      if (current.length >= 20) throw new Error("最多关联20张图片");
      form.setFieldValue("image_urls", [...new Set([...current, url])]);
      toast.success("图片已上传，保存记录后关联生效");
    } catch (error) {
      if (scope.isCurrent() && !controller.signal.aborted)
        toast.error(errorMessage(error));
    } finally {
      uploads.current.delete(controller);
      if (scope.isCurrent()) setUploading(false);
    }
    return false;
  }
  const required = [{ required: true, whitespace: true }];
  useEffect(() => {
    onBusy(save.isPending || uploading);
    return () => onBusy(false);
  }, [onBusy, save.isPending, uploading]);
  return (
    <Form
      form={form}
      layout="vertical"
      disabled={save.isPending || uploading}
      initialValues={
        record ?? {
          category_id: 1,
          handling_status: "unhandled",
          content: null,
          related_url: null,
          image_urls: [],
        }
      }
      onFinish={(values) =>
        save.mutate({
          id: record?.id,
          values: {
            category_id: values.category_id,
            title: values.title.trim(),
            short_title: values.short_title.trim(),
            summary: values.summary.trim(),
            event_overview: values.event_overview?.trim() || null,
            problem_points: values.problem_points?.trim() || null,
            demands: values.demands?.trim() || null,
            rights_copy: values.rights_copy?.trim() || null,
            content: values.content?.trim() || null,
            handling_status: values.handling_status ?? null,
            related_url: values.related_url?.trim() || null,
            image_urls: values.image_urls ?? [],
          },
        })
      }
    >
      {save.isError && (
        <Alert
          className="mb-4"
          type="error"
          showIcon
          title={errorMessage(save.error)}
        />
      )}
      <Form.Item label="标题" name="title" rules={[...required, { max: 200 }]}>
        <Input maxLength={200} showCount />
      </Form.Item>
      <Form.Item
        label="列表简化标题"
        name="short_title"
        extra="仅用于列表，1～8个字符；与完整详情标题分别保存。"
        rules={[{
          validator: (_, value: unknown) => {
            const length = typeof value === 'string' ? Array.from(value.trim()).length : 0;
            return length >= 1 && length <= 8 ? Promise.resolve() : Promise.reject(new Error('简化标题须为1～8个字符（去除首尾空白后）'));
          },
        }]}
      >
        <Input showCount={{ formatter: ({ value }) => `${Array.from((value ?? '').trim()).length}/8` }} />
      </Form.Item>
      <Form.Item
        label="摘要"
        name="summary"
        rules={[...required, { max: 500 }]}
      >
        <Input.TextArea rows={2} maxLength={500} showCount />
      </Form.Item>
      <div className="grid gap-x-5 sm:grid-cols-2">
        <Form.Item label="分类" name="category_id" rules={[{ required: true }]}>
          <Select
            options={categories.map((label, index) => ({
              label,
              value: index + 1,
            }))}
          />
        </Form.Item>
        <Form.Item label="处理状态" name="handling_status">
          <Select
            allowClear
            placeholder="暂无状态"
            options={Object.entries(statuses)
              .filter(([value]) => value !== "unknown")
              .map(([value, label]) => ({ value, label }))}
          />
        </Form.Item>
      </div>
      {(
        [
          ["event_overview", "事件概述"],
          ["problem_points", "问题点"],
          ["demands", "具体诉求"],
          ["rights_copy", "维权文案"],
        ] as const
      ).map(([name, label]) => (
        <Form.Item
          key={name}
          label={label}
          name={name}
          rules={[...(record ? [] : required), { max: 16000 }]}
        >
          <Input.TextArea rows={3} placeholder="纯文本，支持换行" />
        </Form.Item>
      ))}
      <Form.Item
        label="历史正文（兼容字段，不替代四块详情）"
        name="content"
        rules={[{ max: 16000 }]}
      >
        <Input.TextArea rows={3} />
      </Form.Item>
      <Form.Item
        label="关联链接"
        name="related_url"
        rules={[
          { max: 2083 },
          {
            validator: (_, value) =>
              !value || (/^https?:\/\//i.test(value) && URL.canParse(value))
                ? Promise.resolve()
                : Promise.reject(new Error("请输入 HTTP / HTTPS 链接")),
          },
        ]}
      >
        <Input />
      </Form.Item>
      <Card
        size="small"
        title="证据图片（最多20张，按顺序展示）"
        className="mb-4"
      >
        <Form.Item
          name="image_urls"
          rules={[
            {
              validator: (_, urls: string[] = []) =>
                urls.length <= 20 &&
                new Set(urls).size === urls.length &&
                urls.every(
                  (url) =>
                    url.length <= 2083 &&
                    /^https?:\/\//i.test(url) &&
                    URL.canParse(url),
                )
                  ? Promise.resolve()
                  : Promise.reject(
                      new Error(
                        "图片必须为不重复的有效 HTTP / HTTPS 地址，最多20张",
                      ),
                    ),
            },
          ]}
        >
          <ImageAddresses />
        </Form.Item>
        <Upload
          accept="image/*"
          showUploadList={false}
          beforeUpload={upload}
          disabled={uploading || save.isPending || imageUrls.length >= 20}
        >
          <Button loading={uploading}>上传图片</Button>
        </Upload>
        <p className="mt-2 text-slate-500">
          删除地址只解除记录关联，不删除存储文件。支持粘贴已上传的图片地址。
        </p>
        <Space wrap className="mt-3">
          <Image.PreviewGroup>
            {imageUrls.map(
              (url: string) =>
                /^https?:\/\//i.test(url) && (
                  <Image
                    key={url}
                    src={url}
                    width={70}
                    height={70}
                    style={{ objectFit: "cover" }}
                    alt="证据图预览"
                  />
                ),
            )}
          </Image.PreviewGroup>
        </Space>
      </Card>
      <Space>
        <Button
          type="primary"
          htmlType="submit"
          loading={save.isPending}
          disabled={uploading}
        >
          保存记录
        </Button>
        <Button onClick={onDone}>取消</Button>
      </Space>
    </Form>
  );
}
function ImageAddresses({
  value = [],
  onChange,
}: {
  value?: string[];
  onChange?: (value: string[]) => void;
}) {
  const [text, setText] = useState(value.join("\n"));
  const normalized = text
    .split("\n")
    .map((value) => value.trim())
    .filter(Boolean)
    .join("\n");
  const incoming = value.join("\n");
  return (
    <Input.TextArea
      aria-label="图片地址，每行一张"
      rows={4}
      value={normalized === incoming ? text : incoming}
      onChange={(event) => {
        setText(event.target.value);
        onChange?.(
          event.target.value
            .split("\n")
            .map((value) => value.trim())
            .filter(Boolean),
        );
      }}
      placeholder="每行一个图片地址，调整行顺序即调整图片顺序"
    />
  );
}
