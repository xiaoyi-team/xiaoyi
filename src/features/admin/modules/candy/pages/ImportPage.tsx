import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Card, Space, Upload } from "antd";
import { toast } from "sonner";
import { AdminPageHeader } from "../../../shared/AdminPageHeader";
import { useAdminQueryScope } from "../../../query/useAdminQueryScope";
import { downloadTemplate, importGoods } from "../service";
import { errorMessage } from "../useWorkspace";

export default function ImportPage() {
  const scope = useAdminQueryScope();
  const client = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [downloading, setDownloading] = useState(false);
  const controllers = useRef(new Set<AbortController>());
  useEffect(() => {
    const active = controllers.current;
    return () => {
      for (const controller of active) controller.abort();
    };
  }, []);
  const mutation = useMutation({
    mutationFn: async (file: File) => {
      const controller = new AbortController();
      controllers.current.add(controller);
      try {
        return await scope.query(controller.signal, (signal) =>
          importGoods(file, signal, scope.isCurrent),
        );
      } finally {
        controllers.current.delete(controller);
      }
    },
    onMutate: () => ({ scope, key: scope.key("candy", "goods") }),
    onSuccess: async (_result, _file, context) => {
      if (!context.scope.isCurrent()) return;
      await client.invalidateQueries({ queryKey: context.key });
      if (context.scope.isCurrent())
        toast("导入请求已返回，请核对下方结果和图鉴列表");
    },
    onError: (error) => {
      if (scope.isCurrent()) toast.error(errorMessage(error));
    },
    retry: false,
  });
  async function download() {
    if (downloading) return;
    const controller = new AbortController();
    controllers.current.add(controller);
    setDownloading(true);
    try {
      const blob = await scope.query(controller.signal, signal => downloadTemplate(signal, scope.isCurrent));
      if (!scope.isCurrent()) return;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `官谷导入模板.${blob.type.includes("csv") ? "csv" : blob.type.includes("spreadsheet") || blob.type.includes("excel") ? "xlsx" : "bin"}`;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      if (scope.isCurrent() && !controller.signal.aborted)
        toast.error(errorMessage(error));
    } finally {
      controllers.current.delete(controller);
      if (scope.isCurrent()) setDownloading(false);
    }
  }
  return (
    <section className="space-y-6">
      <AdminPageHeader
        title="批量导入与模板"
        description="先下载接口提供的模板，保留列名和格式，填写商品资料后提交。"
        actions={
          <Link to="/admin/candy/goods">
            <Button>返回图鉴</Button>
          </Link>
        }
      />
      <div className="grid gap-5 md:grid-cols-2">
        <Card title="1. 下载模板">
          <p className="mb-5 text-slate-500">
            使用当前管理员身份下载最新模板，避免沿用旧字段。
          </p>
          <Button
            onClick={() => {
              void download();
            }}
            loading={downloading}
          >
            下载导入模板
          </Button>
        </Card>
        <Card title="2. 上传并导入">
          <Upload
            maxCount={1}
            beforeUpload={(file) => {
              setFile(file);
              mutation.reset();
              return false;
            }}
            onRemove={() => {
              setFile(null);
              mutation.reset();
            }}
            disabled={mutation.isPending}
          >
            <Button>选择已填写的文件</Button>
          </Upload>
          <p className="my-4 text-slate-500">
            按模板原格式上传。提交期间请勿重复操作；网络异常后先核对列表再决定是否重试。
          </p>
          <Space>
            <Button
              type="primary"
              disabled={!file || mutation.isPending}
              loading={mutation.isPending}
              onClick={() => {
                if (file) mutation.mutate(file);
              }}
            >
              开始导入
            </Button>
            <Link to="/admin/candy/goods">查看图鉴</Link>
          </Space>
        </Card>
      </div>
      {mutation.isError && (
        <Alert type="error" showIcon title={errorMessage(mutation.error)} />
      )}
      {mutation.data && (
        <Card title="服务端导入结果">
          <pre className="overflow-auto whitespace-pre-wrap break-words text-sm">
            {JSON.stringify(mutation.data, null, 2)}
          </pre>
        </Card>
      )}
    </section>
  );
}
