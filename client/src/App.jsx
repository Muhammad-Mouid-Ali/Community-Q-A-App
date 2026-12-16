import { App as AntApp, Button, Card, Flex, Input, Tag, Typography } from 'antd';

export default function App() {
  const { message } = AntApp.useApp();
  return (
    <Flex justify="center" align="center" style={{ minHeight: '100vh', padding: 16 }}>
      <Card style={{ width: '100%', maxWidth: 420 }}>
        <Flex vertical gap={16}>
          <Typography.Title level={3} style={{ fontFamily: 'Space Grotesk', margin: 0 }}>
            Hello AskHive
          </Typography.Title>
          <Input placeholder="Ask a question..." />
          <Flex gap={8}>
            <Tag>react</Tag>
            <Tag>express</Tag>
          </Flex>
          <Button type="primary" onClick={() => message.success('Theme works!')}>
            Ask a question
          </Button>
        </Flex>
      </Card>
    </Flex>
  );
}