import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Button, Card, Flex, Form, Input, Select, Typography } from "antd";
import { EditOutlined, SendOutlined, TagOutlined } from "@ant-design/icons";
import api from "../api/client";
import { useScreen } from "../hooks/useScreen";
import MarkdownEditor from "./MarkdownEditor";
import CoverPicker from "./CoverPicker";

// The same rules the server checks (server/src/utils/postValidators.js),
// so most mistakes are caught before anything is sent.
const TITLE_MIN = 5;
const TITLE_MAX = 200;
const BODY_MAX = 50000;
const TAGS_MAX = 5;
const TAG_RE = /^[a-z0-9][a-z0-9+#.-]{0,49}$/;

// Trim, lowercase and drop duplicate tags, the same way the server cleans them.
function cleanTags(tags = []) {
  return [...new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean))];
}

// One form for both Ask (new post) and Edit (Lesson 7, Step 4).
//   initialValues  { title, body, tags } to start from (empty for a new post)
//   submitLabel    text on the main button
//   onSubmit(values) does the API call; if it throws a server validation error,
//                  the messages are shown under the matching fields.
//   cover          "full" (pick/replace/remove), "replace" (can't remove a saved cover)
//                  or "hidden" (no cover field, e.g. the superadmin editing someone else's post)
export default function PostForm({ initialValues, submitLabel, onSubmit, cover = "full" }) {
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const { isPhone } = useScreen();
  const [submitting, setSubmitting] = useState(false);
  const [tagOptions, setTagOptions] = useState([]);

  // Existing tags as suggestions. You can still type a brand-new tag.
  useEffect(() => {
    api
      .get("/api/tags")
      .then((res) => setTagOptions(res.data.tags.map((t) => ({ value: t.name, label: t.name }))))
      .catch(() => setTagOptions([]));
  }, []);

  async function handleFinish(values) {
    setSubmitting(true);
    try {
      await onSubmit({
        title: values.title.trim(),
        body: values.body.trim(),
        tags: cleanTags(values.tags),
        cover: values.cover ?? null, // null, a File to upload, or the current cover's path
      });
    } catch (err) {
      // { error: { details: { title: "...", tags: "..." } } } -> red text under those fields
      const details = err.response?.data?.error?.details;
      if (details) {
        form.setFields(Object.entries(details).map(([name, msg]) => ({ name, errors: [msg] })));
      }
      setSubmitting(false);
    }
  }

  return (
    <Card styles={{ body: { padding: isPhone ? 16 : 28 } }}>
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={{ title: "", body: "", tags: [], cover: null, ...initialValues }}
        onFinish={handleFinish}
        size="large"
      >
        <Form.Item
          name="title"
          label={<b>Title</b>}
          extra="Summarize the problem in one sentence."
          rules={[
            { required: true, whitespace: true, message: "Please add a title" },
            { min: TITLE_MIN, max: TITLE_MAX, message: `Title must be ${TITLE_MIN}-${TITLE_MAX} characters` },
          ]}
        >
          <Input
            prefix={<EditOutlined style={{ color: "#0F766E" }} />}
            placeholder="e.g. How do I paginate results with Prisma?"
            showCount
            maxLength={TITLE_MAX}
          />
        </Form.Item>

        <Form.Item
          name="body"
          label={<b>Body</b>}
          extra="Explain what you tried and what you expected. Markdown is supported."
          rules={[
            { required: true, whitespace: true, message: "Please describe your question" },
            { max: BODY_MAX, message: `Body must be at most ${BODY_MAX} characters` },
          ]}
        >
          <MarkdownEditor placeholder="What are you trying to do? What did you try? What happened?" />
        </Form.Item>

        {/* antd's tag picker treats Tab like Enter: it would add or remove the highlighted
            suggestion. Catching Tab here (before the picker sees it) keeps Tab doing only
            what it should: move to the next field. A half-typed tag is still added on leaving. */}
        <div onKeyDownCapture={(e) => e.key === "Tab" && e.stopPropagation()}>
          <Form.Item
            name="tags"
            label={<b>Tags</b>}
            extra="Add up to 5 tags so the right people find it. Type and press Enter."
            normalize={cleanTags}
            rules={[
              {
                validator(_, tags = []) {
                  if (tags.length > TAGS_MAX) return Promise.reject(new Error(`At most ${TAGS_MAX} tags`));
                  const bad = tags.find((t) => !TAG_RE.test(t));
                  if (bad) {
                    return Promise.reject(
                      new Error(`"${bad}" isn't a valid tag: use letters, numbers and + # . - (no spaces)`),
                    );
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            <Select
              mode="tags"
              prefix={<TagOutlined />}
              placeholder="e.g. react, prisma"
              options={tagOptions}
              maxCount={TAGS_MAX}
              tokenSeparators={[",", " "]}
            />
          </Form.Item>
        </div>

        {cover !== "hidden" && (
          <Form.Item
            name="cover"
            label={
              <span>
                <b>Cover photo</b> <Typography.Text type="secondary">(optional)</Typography.Text>
              </span>
            }
            extra="Shown at the top of your post and as a thumbnail in the feed."
          >
            <CoverPicker canRemoveSaved={cover === "full"} />
          </Form.Item>
        )}

        <Flex
          justify="flex-end"
          gap={10}
          wrap
          style={{ paddingTop: 16, borderTop: "1px solid #E4E7E4" }}
        >
          <Button onClick={() => navigate(-1)} block={isPhone}>
            Cancel
          </Button>
          <Button type="primary" htmlType="submit" icon={<SendOutlined />} loading={submitting} block={isPhone}>
            {submitLabel}
          </Button>
        </Flex>
      </Form>
    </Card>
  );
}
