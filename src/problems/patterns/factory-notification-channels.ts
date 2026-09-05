import type { Problem, TestCase } from '../types'
import cases from './factory-notification-channels.tests.json'
import referencePython from './factory-notification-channels.reference.py?raw'
import runnerPython from './factory-notification-channels.runner.py?raw'
import starterPython from './factory-notification-channels.starter.py?raw'

const description = `
<p>Một dịch vụ cần gửi thông báo qua nhiều kênh, và số kênh sẽ còn tăng. Bài này luyện mẫu Factory: nơi tạo đối tượng được gom về một chỗ và mở rộng bằng cách đăng ký thêm, không phải bằng cách sửa mã cũ.</p>

<h3>Ba kênh gửi</h3>
<ul>
  <li><code>EmailNotification(sender)</code> với <code>sender</code> mặc định là <code>no-reply</code>. Trả về <code>email NGƯỜI_GỬI -&gt; NGƯỜI_NHẬN: NỘI_DUNG</code>.</li>
  <li><code>SmsNotification(max_length)</code> với mặc định là 20. Nếu nội dung dài hơn giới hạn thì cắt còn <code>max_length - 3</code> ký tự rồi nối thêm ba dấu chấm. Trả về <code>sms -&gt; NGƯỜI_NHẬN: NỘI_DUNG</code>.</li>
  <li><code>PushNotification(priority)</code> với mặc định là <code>normal</code>. Trả về <code>push[MỨC] -&gt; NGƯỜI_NHẬN: NỘI_DUNG</code>.</li>
</ul>

<h3>Lớp NotificationFactory</h3>
<ul>
  <li><code>register(kind, builder)</code> gắn một loại vào một hàm dựng. Hàm dựng nhận đúng một tham số là dict cấu hình và trả về đối tượng gửi tin.</li>
  <li><code>unregister(kind)</code> gỡ một loại. Gỡ loại không có thì không làm gì.</li>
  <li><code>kinds()</code> trả về danh sách loại theo thứ tự đăng ký.</li>
  <li><code>create(kind, config)</code> gọi hàm dựng tương ứng và trả về đối tượng mới. Mỗi lần gọi phải trả về một đối tượng khác nhau. Loại chưa đăng ký thì ném <code>KeyError</code>.</li>
  <li><code>send(kind, recipient, message, config)</code> tạo rồi gửi luôn, trả về chuỗi kết quả.</li>
</ul>

<h3>Hàm default_factory</h3>
<p>Trả về một factory đã đăng ký sẵn ba loại theo đúng thứ tự <code>email</code>, <code>sms</code>, <code>push</code>. Cấu hình truyền vào phải đè lên giá trị mặc định của lớp tương ứng.</p>

<h3>Điều kiện quyết định</h3>
<p>Bộ chấm đăng ký thêm một loại do chính nó viết, và ở một case nó đăng ký đè lên loại <code>email</code>. Factory phải xử lý được cả hai mà không cần biết lớp đó là gì.</p>
`

export const factoryNotificationChannels: Problem = {
  slug: 'factory-notification-channels',
  title: 'Factory: kênh gửi thông báo',
  difficulty: 'Easy',
  category: 'pattern',
  topics: ['Factory', 'Sổ đăng ký', 'Cấu hình'],
  oopFocus: [
    'Gom việc tạo đối tượng về một chỗ',
    'Mở rộng bằng đăng ký thay vì sửa mã cũ',
    'Tách cấu hình khỏi lớp dùng nó',
  ],
  summary:
    'Cài một factory có sổ đăng ký cho các kênh gửi thông báo. Thêm kênh mới không được đụng vào factory.',
  description,
  levels: [
    {
      level: 1,
      title: 'Ba kênh và factory mặc định',
      goal: 'Dựng đối tượng theo loại và cấu hình',
      description:
        'Cài ba lớp gửi tin và hàm default_factory. Chú ý luật cắt chuỗi của sms và luật cấu hình đè lên mặc định.',
    },
    {
      level: 2,
      title: 'Sổ đăng ký đầy đủ',
      goal: 'Gỡ loại, báo lỗi, tạo đối tượng mới mỗi lần',
      description:
        'Loại chưa đăng ký thì ném KeyError. Hai lần gọi create cùng một loại phải cho ra hai đối tượng khác nhau, không được dùng lại một thể hiện dùng chung.',
    },
    {
      level: 3,
      title: 'Kênh lạ',
      goal: 'Đăng ký thêm và đăng ký đè',
      description:
        'Bộ chấm đăng ký một lớp của riêng nó, và ở một case nó đè lên loại email có sẵn. Factory phải nhận cả hai một cách tự nhiên.',
    },
  ],
  hints: [
    'Lưu hàm dựng chứ đừng lưu lớp. Như vậy loại nào cần cấu hình riêng vẫn gói gọn được trong hàm dựng của nó.',
    'Trong create hãy sao chép dict cấu hình trước khi truyền đi, tránh việc người gọi sửa được trạng thái bên trong.',
    'Đừng cache đối tượng đã tạo. Đề yêu cầu mỗi lần create là một đối tượng mới.',
    'Luật cắt sms là cắt còn max_length trừ 3 ký tự rồi nối ba dấu chấm, chỉ khi nội dung dài hơn max_length.',
  ],
  editorial: `
<p>Factory có ích khi phần quyết định tạo cái gì bị lặp lại ở nhiều nơi, hoặc khi danh sách loại còn dài ra theo thời gian.</p>
<h3>Vì sao lưu hàm dựng chứ không lưu lớp</h3>
<p>Nếu sổ đăng ký chỉ lưu lớp thì factory phải biết mỗi lớp nhận tham số gì để dựng nó. Lưu một hàm nhận dict cấu hình thì mỗi loại tự lo phần đọc cấu hình của mình, và factory không cần biết gì thêm.</p>
<h3>Vì sao mỗi lần tạo một đối tượng mới</h3>
<p>Đối tượng gửi tin ở đây giữ cấu hình riêng. Nếu dùng chung một thể hiện thì cấu hình của lần gửi này rò sang lần gửi khác. Đây là nhóm lỗi rất khó truy vết trong hệ thực.</p>
<h3>Bẫy hay gặp</h3>
<ul>
  <li>Viết một chuỗi if theo tên loại ngay trong create. Nó chạy được nhưng phá đúng mục đích của bài.</li>
  <li>Dùng thẳng dict cấu hình mà người gọi truyền vào, để họ sửa được từ bên ngoài.</li>
  <li>Quên rằng đăng ký đè phải thay hẳn hành vi cũ của loại đó.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
