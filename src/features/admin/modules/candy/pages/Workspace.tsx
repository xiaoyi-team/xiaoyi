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
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Upload,
} from "antd";
import { AdminPageHeader } from "../../../shared/AdminPageHeader";
import { AdminErrorState } from "../../../shared/AdminErrorState";
import { AdminLoadingState } from "../../../shared/AdminLoadingState";
import { AdminEmptyState } from "../../../shared/AdminEmptyState";
import { useAdminQueryScope } from "../../../query/useAdminQueryScope";
import { SquareCropEditor } from "../SquareCropEditor";
import {
  getGoods,
  listGoods,
  removeGoods,
  saveGoods,
  uploadCover,
  type Cover,
  type Goods,
  type GoodsInput,
} from "../service";
import { errorMessage, useSave } from "../useWorkspace";
import { candyCategories } from "../../../../../pages/candy/categories";

const base = "/admin/candy";
const categories = candyCategories;
const entries = [
  { to: "import", label: "批量导入与模板", text: "下载模板并批量导入官谷资料" },
  { to: "goods", label: "官谷图鉴", text: "搜索、查看与维护全部商品" },
  { to: "goods/new", label: "新增谷子", text: "录入名称、分类、系列及封面" },
  {
    to: "categories",
    label: "分类与系列",
    text: "按分类浏览，按系列关键词检索",
  },
  { to: "images", label: "封面管理", text: "编辑原图、缩略图与展示位置" },
];
const urlRule = {
  type: "url" as const,
  message: "请输入有效的 HTTP / HTTPS 地址",
  pattern: /^https?:\/\//i,
};

export default function Workspace() {
  const [busy, setBusy] = useState(false);
  const scope = useAdminQueryScope();
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const [keyword, setKeyword] = useState(params.get("keyword") ?? "");
  const isNew = location.pathname.endsWith("/goods/new");
  const overview =
    location.pathname === base || location.pathname === base + "/";
  const taxonomy = location.pathname.endsWith("/categories");
  const images = location.pathname.endsWith("/images");
  const category = params.get("category") || undefined;
  const page = Math.max(1, Number(params.get("page")) || 1);
  const query = { keyword: params.get("keyword") ?? "", category, page };
  const data = useQuery({
    queryKey: scope.key("candy", "goods", "list", query),
    queryFn: ({ signal }) =>
      scope.query(signal, (signal) => listGoods(query, signal, scope.isCurrent)),
  });
  const detail = useQuery({
    queryKey: scope.key("candy", "goods", "detail", id),
    enabled: !!id && /^[1-9]\d*$/.test(id),
    queryFn: ({ signal }) =>
      scope.query(signal, (signal) => getGoods(Number(id), signal, scope.isCurrent)),
  });
  const remove = useSave("goods", removeGoods, () => undefined);
  const update = (values: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(values)) {
      if (value === undefined || value === "") next.delete(key);
      else next.set(key, String(value));
    }
    setParams(next);
  };
  const title = overview
    ? "糖果屋"
    : taxonomy
      ? "分类与系列"
      : images
        ? "封面管理"
        : "官谷图鉴";
  return (
    <section className="space-y-6">
      <AdminPageHeader
        title={title}
        description="维护官谷图鉴内容；用户个人收藏、持有数量与价格不在此处修改。"
        actions={
          <Link to={`${base}/goods/new`}>
            <Button type="primary">新增谷子</Button>
          </Link>
        }
      />
      <Space wrap>
        {entries.map((entry) => (
          <Link key={entry.to} to={`${base}/${entry.to}`}>
            <Button
              type={
                location.pathname.endsWith(`/${entry.to}`)
                  ? "primary"
                  : "default"
              }
            >
              {entry.label}
            </Button>
          </Link>
        ))}
      </Space>
      {overview && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <Statistic title="图鉴商品总数" value={data.data?.total ?? "—"} />
            </Card>
            <Card>
              <Statistic
                title="当前页条目"
                value={data.data?.list.length ?? "—"}
              />
            </Card>
            <Card>
              <Statistic title="列表页数" value={data.data?.pages ?? "—"} />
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
        <Card title="分类浏览">
          <p className="mb-4 text-slate-500">
            分类和系列保存在每件商品中；在商品编辑页维护，不另建分类接口。以下为前台常用分类，也可以搜索自定义分类。
          </p>
          <Space wrap>
            {categories.map((name) => (
              <Link
                key={name}
                to={`${base}/goods?category=${encodeURIComponent(name)}`}
              >
                <Button>{name}</Button>
              </Link>
            ))}
          </Space>
        </Card>
      )}
      <Card
        title={images ? "封面与展示位置" : "商品列表"}
        extra={
          <Button
            onClick={() => {
              void data.refetch();
            }}
          >
            刷新
          </Button>
        }
      >
        <div className="mb-5 flex flex-wrap gap-3">
          <Input.Search
            aria-label="搜索名称或系列"
            placeholder="搜索谷子名称、系列"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            onSearch={(value) => update({ keyword: value.trim(), page: 1 })}
            style={{ maxWidth: 320 }}
            allowClear
          />
          <Select
            aria-label="分类筛选"
            placeholder="全部分类"
            allowClear
            value={category}
            onChange={(value) => update({ category: value, page: 1 })}
            options={categories.map((value) => ({ label: value, value }))}
            style={{ minWidth: 150 }}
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
        {data.isPending ? (
          <AdminLoadingState message="正在加载官谷图鉴…" />
        ) : data.isError ? (
          <AdminErrorState
            title="图鉴加载失败"
            description={errorMessage(data.error)}
            onRetry={() => {
              void data.refetch();
            }}
          />
        ) : (
          <Table<Goods>
            rowKey="id"
            dataSource={data.data.list}
            scroll={{ x: 850 }}
            pagination={{
              current: page,
              pageSize: data.data.size,
              total: data.data.total,
              showSizeChanger: false,
              onChange: (page) => update({ page }),
              showTotal: (total) => `共 ${total} 件`,
            }}
            locale={{
              emptyText: (
                <AdminEmptyState
                  title="没有匹配的谷子"
                  description="调整搜索条件，或新增图鉴商品。"
                />
              ),
            }}
            columns={[
              {
                title: "封面",
                key: "cover",
                width: 90,
                render: (_, goods) =>
                  goods.cover_img?.img_url ? (
                    <Image
                      width={58}
                      height={58}
                      style={{ objectFit: "contain" }}
                      src={goods.cover_img.img_url}
                      alt={goods.goods_name}
                    />
                  ) : (
                    "无封面"
                  ),
              },
              {
                title: "名称",
                dataIndex: "goods_name",
                render: (name, goods) => (
                  <Link to={`${base}/goods/${goods.id}${location.search}`}>{name}</Link>
                ),
              },
              {
                title: "分类",
                dataIndex: "category",
                render: (value) => <Tag>{value}</Tag>,
              },
              { title: "系列", dataIndex: "series_name" },
              {
                title: images ? "展示位置 X / Y" : "尺寸 / 官方售价",
                key: "properties",
                render: (_, goods) =>
                  images
                    ? `${goods.cover_img.pos_x} / ${goods.cover_img.pos_y}`
                    : `${goods.size || "—"} / ${typeof goods.price === 'number' ? `¥ ${goods.price}` : '—'}`,
              },
              {
                title: "操作",
                key: "action",
                render: (_, goods) => (
                  <Space>
                    <Link to={`${base}/goods/${goods.id}${location.search}`}>编辑</Link>
                    <Popconfirm
                      title="删除这件谷子？"
                      description="删除会级联删除用户持有记录，无法撤销。"
                      onConfirm={() => remove.mutateAsync(goods.id)}
                      okButtonProps={{
                        danger: true,
                        loading: remove.isPending,
                      }}
                    >
                      <Button type="link" danger disabled={remove.isPending}>
                        删除
                      </Button>
                    </Popconfirm>
                  </Space>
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
          title={isNew ? "新增谷子" : "编辑谷子"}
          footer={null}
          width={800}
          onCancel={() => {
            if (!busy) navigate(`${base}/goods${location.search}`);
          }}
          destroyOnHidden
        >
          {id && !/^[1-9]\d*$/.test(id) ? (
            <Alert type="error" title="商品 ID 无效" />
          ) : id && detail.isPending ? (
            <AdminLoadingState message="正在读取商品详情…" />
          ) : id && detail.isError ? (
            <AdminErrorState
              title="无法读取商品"
              description={errorMessage(detail.error)}
              onRetry={() => {
                void detail.refetch();
              }}
            />
          ) : (
            <GoodsEditor
              key={id ?? "new"}
              goods={detail.data}
              onBusy={setBusy}
              onDone={() => {
                setBusy(false);
                navigate(`${base}/goods${location.search}`);
              }}
            />
          )}
        </Modal>
      )}
    </section>
  );
}

function GoodsEditor({
  goods,
  onDone,
  onBusy,
}: {
  goods?: Goods;
  onDone: () => void;
  onBusy: (busy: boolean) => void;
}) {
  const save = useSave("goods", saveGoods, onDone);
  const [form] = Form.useForm<GoodsInput>();
  const scope = useAdminQueryScope();
  const uploadRef = useRef<AbortController | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  useEffect(() => () => uploadRef.current?.abort(), []);
  async function upload(file: File) {
    if (uploadRef.current) return false;
    if (!file.type.startsWith('image/')) { setUploadError('请选择图片文件'); return false; }
    const controller = new AbortController();
    uploadRef.current = controller;
    setUploading(true);
    setUploadError('');
    try {
      const result = await scope.query(controller.signal, signal => uploadCover(file, signal, scope.isCurrent));
      if (!controller.signal.aborted && scope.isCurrent()) form.setFieldsValue({ cover_img: result });
    } catch (error) {
      if (!controller.signal.aborted && scope.isCurrent()) setUploadError(errorMessage(error));
    } finally {
      uploadRef.current = null;
      if (!controller.signal.aborted && scope.isCurrent()) setUploading(false);
    }
    return false;
  }
  const cover = Form.useWatch(["cover_img", "img_url"], form);
  const coverValue = Form.useWatch("cover_img", form) as Cover | undefined;
  useEffect(() => {
    onBusy(save.isPending || uploading);
    return () => onBusy(false);
  }, [onBusy, save.isPending, uploading]);
  return (
    <Form
      form={form}
      layout="vertical"
      disabled={save.isPending || uploading}
      initialValues={{
        ...(goods ?? {
          category: "徽章",
          series_name: "",
          size: "",
          price: 0,
          sort_time: new Date().toISOString(),
        }),
        // 裁剪参数必须有初始值并注册为字段，setFieldsValue/useWatch/onFinish 才会稳定保留与提交。
        cover_img: {
          img_key: "",
          img_url: "",
          thumbnail_url: "",
          pos_x: 50,
          pos_y: 50,
          scale: 1,
          ...(goods?.cover_img ?? {}),
        },
      }}
      onFinish={(values) => save.mutate({ id: goods?.id, values })}
    >
      {save.isError && (
        <Alert
          className="mb-4"
          type="error"
          showIcon
          title={errorMessage(save.error)}
        />
      )}
      <div className="grid gap-x-5 sm:grid-cols-2">
        <Form.Item
          label="谷子名称"
          name="goods_name"
          rules={[{ required: true, whitespace: true }]}
        >
          <Input />
        </Form.Item>
        <Form.Item
          label="分类"
          name="category"
          rules={[{ required: true, whitespace: true }]}
        >
          <Input placeholder="如徽章、立牌、色纸" />
        </Form.Item>
        <Form.Item label="所属系列" name="series_name">
          <Input />
        </Form.Item>
        <Form.Item label="尺寸" name="size">
          <Input />
        </Form.Item>
        <Form.Item label="官方售价（元）" name="price" rules={[{ required: true, message: '请填写官方售价' }, { type: 'number', min: 0, message: '官方售价不能小于0' }]}>
          <InputNumber min={0} precision={2} step={0.01} prefix="¥" className="w-full" />
        </Form.Item>
        <Form.Item
          label="排序时间（含时区 ISO 格式）"
          name="sort_time"
          rules={[
            { required: true },
            {
              validator: (_, value) =>
                value && !Number.isNaN(Date.parse(value))
                  ? Promise.resolve()
                  : Promise.reject(new Error("请输入有效时间")),
            },
          ]}
        >
          <Input placeholder="2026-12-01T12:00:00+08:00" />
        </Form.Item>
      </div>
      <Card size="small" title="封面图片" className="mb-4">
        <p className="mb-3 text-slate-500">
          选择图片上传后自动居中铺满展示框；拖动或缩放调整显示区域，点击“保存商品”后生效。
        </p>
        <Upload accept="image/*" showUploadList={false} beforeUpload={upload} disabled={save.isPending || uploading}>
          <Button loading={uploading} disabled={save.isPending || uploading} className="mb-3">{cover ? '更换封面图片' : '选择图片上传'}</Button>
        </Upload>
        {uploadError && <Alert type="error" showIcon title={uploadError} className="mb-3" />}
        <Form.Item
          label="图片资源 Key"
          name={["cover_img", "img_key"]}
          rules={[{ required: true, whitespace: true }]}
        >
          <Input />
        </Form.Item>
        <Form.Item
          label="原图地址"
          name={["cover_img", "img_url"]}
          rules={[{ required: true }, urlRule]}
        >
          <Input />
        </Form.Item>
        <Form.Item
          label="缩略图地址"
          name={["cover_img", "thumbnail_url"]}
          rules={[{ required: true }, urlRule]}
        >
          <Input />
        </Form.Item>
        {/* 裁剪位置/缩放注册为隐藏字段，保证拖拽结果随表单保存，且 useWatch 能回传编辑器 */}
        <Form.Item name={["cover_img", "pos_x"]} hidden>
          <InputNumber />
        </Form.Item>
        <Form.Item name={["cover_img", "pos_y"]} hidden>
          <InputNumber />
        </Form.Item>
        <Form.Item name={["cover_img", "scale"]} hidden>
          <InputNumber />
        </Form.Item>
        {coverValue?.img_url && /^https?:\/\//i.test(coverValue.img_url) ? (
          <SquareCropEditor
            key={coverValue.img_url}
            cover={{ ...coverValue, pos_x: coverValue.pos_x ?? 50, pos_y: coverValue.pos_y ?? 50, scale: coverValue.scale ?? 1 }}
            onChange={(next) => form.setFieldsValue({ cover_img: next })}
          />
        ) : (
          <p className="text-sm text-slate-400">上传或填写图片地址后，可在此拖拽调整显示位置与大小。</p>
        )}
      </Card>
      <Space>
        <Button type="primary" htmlType="submit" loading={save.isPending}>
          保存商品
        </Button>
        <Button onClick={onDone}>取消</Button>
      </Space>
    </Form>
  );
}
