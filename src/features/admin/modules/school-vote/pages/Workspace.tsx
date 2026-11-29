import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  Button,
  Card,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
} from "antd";
import { AdminPageHeader } from "../../../shared/AdminPageHeader";
import { AdminErrorState } from "../../../shared/AdminErrorState";
import { AdminLoadingState } from "../../../shared/AdminLoadingState";
import { AdminEmptyState } from "../../../shared/AdminEmptyState";
import { useAdminQueryScope } from "../../../query/useAdminQueryScope";
import {
  beijingInput,
  listVotes,
  saveVote,
  type Vote,
  type VoteInput,
  type VoteOption,
} from "../service";
import { errorMessage, useSave } from "../useWorkspace";
const base = "/admin/school-vote";
const entries = [
  { to: "votes", label: "全部投票", text: "查看和维护所有投票配置" },
  { to: "votes/new", label: "创建投票", text: "标题、介绍、选项和截止时间" },
  { to: "ongoing", label: "进行中", text: "维护尚未截止的投票" },
  { to: "ended", label: "已结束", text: "查看已截止的投票" },
  { to: "results", label: "结果统计", text: "参与人数与各选项选择人数" },
];
export default function Workspace() {
  const [busy, setBusy] = useState(false);
  const scope = useAdminQueryScope();
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = useParams();
  const [keyword, setKeyword] = useState("");
  const section = location.pathname.split("/")[3] ?? "";
  const overview = !section;
  const isNew = location.pathname.endsWith("/votes/new");
  const results = section === "results";
  const query = useQuery({
    queryKey: scope.key("school-vote", "votes"),
    queryFn: ({ signal }) => scope.query(signal, signal => listVotes(signal, scope.isCurrent)),
  });
  const selected = query.data?.find((vote) => String(vote.id) === id);
  const filtered = (query.data ?? []).filter(
    (vote) =>
      (!["ongoing", "ended"].includes(section) || vote.status === section) &&
      `${vote.title} ${vote.description}`
        .toLowerCase()
        .includes(keyword.trim().toLowerCase()),
  );
  const title =
    entries.find((entry) => entry.to === section)?.label ?? "海事高中";
  return (
    <section className="space-y-6">
      <AdminPageHeader
        title={title}
        description="管理心意征集簿投票。截止状态由服务端计算，已有票数和参与记录始终保留。"
        actions={
          <Link to={`${base}/votes/new`}>
            <Button type="primary">创建投票</Button>
          </Link>
        }
      />
      <Space wrap>
        {entries.map((entry) => (
          <Link key={entry.to} to={`${base}/${entry.to}`}>
            <Button type={section === entry.to ? "primary" : "default"}>
              {entry.label}
            </Button>
          </Link>
        ))}
      </Space>
      {overview && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <Statistic title="全部投票" value={query.data?.length ?? "—"} />
            </Card>
            <Card>
              <Statistic
                title="进行中"
                value={
                  query.data?.filter((vote) => vote.status === "ongoing")
                    .length ?? "—"
                }
              />
            </Card>
            <Card>
              <Statistic
                title="已结束"
                value={
                  query.data?.filter((vote) => vote.status === "ended")
                    .length ?? "—"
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
      {results && (
        <Alert
          type="info"
          showIcon
          title="统计按实际人数展示"
          description="每人每场计1位参与者；多选时，同一人可计入多个选项，各项人数之和可能大于参与人数。"
        />
      )}
      <Card
        title={results ? "投票结果" : "投票列表"}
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
        <Input.Search
          aria-label="搜索投票标题或介绍"
          placeholder="搜索投票标题或介绍"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          allowClear
          style={{ maxWidth: 340, marginBottom: 20 }}
        />
        {query.isPending ? (
          <AdminLoadingState message="正在加载投票…" />
        ) : query.isError ? (
          <AdminErrorState
            title="投票加载失败"
            description={errorMessage(query.error)}
            onRetry={() => {
              void query.refetch();
            }}
          />
        ) : (
          <Table<Vote>
            rowKey="id"
            dataSource={filtered}
            scroll={{ x: 850 }}
            pagination={{
              pageSize: 10,
              showSizeChanger: false,
              showTotal: (total) => `共 ${total} 场`,
            }}
            locale={{
              emptyText: (
                <AdminEmptyState
                  title="暂无匹配投票"
                  description="可调整搜索条件或创建新投票。"
                />
              ),
            }}
            expandable={{
              expandedRowRender: (vote) => <VoteResults vote={vote} />,
              rowExpandable: (vote) => vote.options.length > 0,
            }}
            columns={[
              {
                title: "投票标题",
                dataIndex: "title",
                render: (title, vote) => (
                  <Link to={`${base}/votes/${vote.id}`}>{title}</Link>
                ),
              },
              { title: "介绍", dataIndex: "description" },
              {
                title: "模式",
                dataIndex: "selection_mode",
                render: (value) => (value === "multiple" ? "多选" : "单选"),
              },
              {
                title: "状态",
                dataIndex: "status",
                render: (value) => (
                  <Tag color={value === "ongoing" ? "green" : "default"}>
                    {value === "ongoing" ? "进行中" : "已结束"}
                  </Tag>
                ),
              },
              { title: "参与人数", dataIndex: "total_votes" },
              {
                title: "截止时间（北京）",
                dataIndex: "deadline",
                render: (value) =>
                  new Date(value).toLocaleString("zh-CN", {
                    timeZone: "Asia/Shanghai",
                  }),
              },
              {
                title: "操作",
                key: "action",
                render: (_, vote) => (
                  <Link to={`${base}/votes/${vote.id}`}>编辑 / 选项配置</Link>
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
          title={isNew ? "创建投票" : "编辑投票"}
          footer={null}
          width={850}
          onCancel={() => {
            if (!busy) navigate(`${base}/votes`);
          }}
          destroyOnHidden
        >
          {!isNew && query.isPending ? (
            <AdminLoadingState />
          ) : !isNew && query.isError ? (
            <AdminErrorState
              title="无法加载投票"
              description={errorMessage(query.error)}
              onRetry={() => {
                void query.refetch();
              }}
            />
          ) : !isNew && !selected ? (
            <AdminEmptyState title="投票不存在" />
          ) : (
            <VoteEditor
              key={id ?? "new"}
              vote={selected}
              onBusy={setBusy}
              onDone={() => {
                setBusy(false);
                navigate(`${base}/votes`);
              }}
            />
          )}
        </Modal>
      )}
    </section>
  );
}

function VoteResults({ vote }: { vote: Vote }) {
  return (
    <div className="space-y-3">
      <p className="font-medium">
        {vote.title} · 参与 {vote.total_votes} 人
      </p>
      <Table<VoteOption>
        size="small"
        pagination={false}
        rowKey={(option) => String(option.id)}
        dataSource={vote.options}
        columns={[
          { title: "选项", dataIndex: "content" },
          { title: "选择人数", dataIndex: "vote_count", width: 110 },
        ]}
      />
    </div>
  );
}
interface VoteForm extends Omit<VoteInput, "deadline"> {
  deadlineInput: string;
}
function VoteEditor({
  vote,
  onDone,
  onBusy,
}: {
  vote?: Vote;
  onDone: () => void;
  onBusy: (busy: boolean) => void;
}) {
  const [form] = Form.useForm<VoteForm>();
  const save = useSave("votes", saveVote, onDone);
  const countRule = (max: number, required = false) => ({
    validator: (_: unknown, value = "") =>
      (!required || value.trim()) && Array.from(value.trim()).length <= max
        ? Promise.resolve()
        : Promise.reject(
            new Error(`${required ? "必填，" : ""}最多${max}个字符`),
          ),
  });
  const initial = vote
    ? {
        ...vote,
        options: vote.options.map((option) => ({
          id: option.id,
          content: option.content,
        })),
        deadlineInput: beijingInput(vote.deadline),
      }
    : {
        title: "",
        description: "",
        selection_mode: "single",
        options: [{ content: "" }, { content: "" }],
        deadlineInput: "",
      };
  useEffect(() => {
    onBusy(save.isPending);
    return () => onBusy(false);
  }, [onBusy, save.isPending]);
  return (
    <Form
      form={form}
      layout="vertical"
      disabled={save.isPending}
      initialValues={initial}
      onFinish={(values) =>
        save.mutate({
          vote_id: vote?.id,
          title: values.title,
          description: values.description || "",
          selection_mode: values.selection_mode,
          options: values.options,
          deadline: `${values.deadlineInput}:00+08:00`,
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
      <Form.Item
        label="投票标题（最多15个字符）"
        name="title"
        rules={[countRule(15, true)]}
      >
        <Input />
      </Form.Item>
      <Form.Item
        label="投票介绍（最多48个字符）"
        name="description"
        rules={[countRule(48)]}
      >
        <Input.TextArea rows={2} />
      </Form.Item>
      <div className="grid gap-x-5 sm:grid-cols-2">
        <Form.Item
          label="投票模式"
          name="selection_mode"
          rules={[{ required: true }]}
          extra={
            vote && vote.total_votes > 0
              ? "已有参与记录，不能切换投票模式。"
              : undefined
          }
        >
          <Select
            disabled={save.isPending || (!!vote && vote.total_votes > 0)}
            options={[
              { value: "single", label: "单选" },
              { value: "multiple", label: "多选" },
            ]}
          />
        </Form.Item>
        <Form.Item
          label="截止时间（北京时间 UTC+8）"
          name="deadlineInput"
          rules={[{ required: true }]}
        >
          <Input type="datetime-local" />
        </Form.Item>
      </div>
      <Form.List
        name="options"
        rules={[
          {
            validator: (_, options: VoteOption[]) =>
              options?.length >= 2 &&
              new Set(
                options.map((option) => option?.content?.trim().toLowerCase()),
              ).size === options.length
                ? Promise.resolve()
                : Promise.reject(
                    new Error("至少两个选项，内容不可重复（忽略大小写）"),
                  ),
          },
        ]}
      >
        {(fields, { add, remove, move }, { errors }) => (
          <Card size="small" title="候选选项" className="mb-4">
            <p className="mb-3 text-slate-500">
              顺序即前台展示顺序。保留原 ID
              的选项会保留票数；已有选择的选项不能删除。
            </p>
            {fields.map((field, index) => {
              const optionId = form.getFieldValue([
                "options",
                field.name,
                "id",
              ]);
              const original = vote?.options.find(
                (option) => option.id === optionId,
              );
              const voted = (original?.vote_count ?? 0) > 0;
              return (
                <div
                  key={field.key}
                  className="mb-3 rounded-lg border border-slate-200 p-3"
                >
                  <Form.Item name={[field.name, "id"]} hidden>
                    <Input />
                  </Form.Item>
                  <Form.Item
                    label={`选项 ${index + 1}${original ? ` · 已选 ${original.vote_count} 人` : ""}`}
                    name={[field.name, "content"]}
                    rules={[countRule(200, true)]}
                  >
                    <Input />
                  </Form.Item>
                  <Space wrap>
                    <Button
                      size="small"
                      disabled={index === 0}
                      onClick={() => move(index, index - 1)}
                    >
                      上移
                    </Button>
                    <Button
                      size="small"
                      disabled={index === fields.length - 1}
                      onClick={() => move(index, index + 1)}
                    >
                      下移
                    </Button>
                    <Button
                      size="small"
                      danger
                      disabled={fields.length <= 2 || voted}
                      onClick={() => remove(field.name)}
                    >
                      删除选项
                    </Button>
                    {voted && <Tag>已有票数，保留此选项</Tag>}
                  </Space>
                </div>
              );
            })}
            <Form.ErrorList errors={errors} />
            <Button className="mt-3" onClick={() => add({ content: "" })}>
              添加选项
            </Button>
          </Card>
        )}
      </Form.List>
      {vote && (
        <Card size="small" title="当前结果" className="mb-4">
          <VoteResults vote={vote} />
        </Card>
      )}
      <Space>
        <Button type="primary" htmlType="submit" loading={save.isPending}>
          保存投票
        </Button>
        <Button onClick={onDone}>取消</Button>
      </Space>
    </Form>
  );
}
