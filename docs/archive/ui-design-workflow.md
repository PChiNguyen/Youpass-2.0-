# UI Design Workflow — Chậm lại để làm đúng gu

> Mục tiêu: dùng AI để triển khai giao diện nhanh hơn, nhưng vẫn giữ quyền quyết định thiết kế trong tay mình. Áp dụng được cho Our Class, YouPass và các sản phẩm sau này.

---

## 0. Nguyên tắc cốt lõi

**Đừng prompt để AI tự nghĩ ra một giao diện đẹp. Hãy cung cấp định hướng, reference, tiêu chí và feedback để AI hiện thực hóa ý tưởng của mình.**

Phân vai:

- **Mình — Art Director / Product Owner:** quyết định trải nghiệm, cảm giác, bố cục, ưu tiên và tiêu chuẩn đạt.
- **AI — UI Implementer:** phân tích code hiện tại, đề xuất giải pháp, triển khai component/CSS, tối ưu responsive.
- **Cả hai — Design Reviewer:** xem preview, so sánh với mục tiêu, tìm vấn đề và chọn vòng sửa tiếp theo.

Không cần trở thành frontend specialist. Nhưng cần hiểu đủ CSS/layout để mô tả vấn đề và đánh giá kết quả.

### Năm nguyên tắc vận hành

1. **Design before code:** chốt mục đích và hướng hình ảnh trước khi yêu cầu implement.
2. **One section at a time:** chỉ tập trung một section hoặc một nhóm component có liên quan.
3. **One main problem per iteration:** mỗi vòng refinement chỉ xử lý 1–3 vấn đề quan trọng.
4. **Preserve what works:** chỉ rõ chức năng, data, IDs và navigation nào không được làm hỏng.
5. **Consolidate regularly:** sau 2–3 vòng sửa, dọn CSS và design tokens; không xếp override vô hạn.

---

## 1. Workflow chuẩn cho mỗi section

### Step 1 — Define the experience

Trả lời ba câu trước khi mở editor:

- Người dùng vào section này để làm gì?
- Mình muốn họ cảm thấy thế nào?
- Hành động quan trọng nhất là gì?

Ghi ngắn gọn theo mẫu:

```text
Section:
User goal:
Desired feeling:
Primary action:
Secondary action:
What must stay functional:
```

Ví dụ — Our Class / Memories:

```text
User goal: tìm và xem lại các kỷ niệm theo từng năm.
Desired feeling: ấm áp, hoài niệm, giống đang lật một cuốn yearbook.
Primary action: chọn một sự kiện rồi mở album.
Secondary action: mở profile của người xuất hiện trong kỷ niệm.
```

Ví dụ — YouPass:

```text
User goal: tìm bài luyện tập và hiểu mình đang tiến bộ thế nào.
Desired feeling: tập trung, rõ ràng, đáng tin cậy, không gây áp lực.
Primary action: bắt đầu hoặc tiếp tục một bài luyện tập.
Secondary action: xem feedback và tiến độ.
```

Không bê nguyên visual style từ dự án này sang dự án khác. Mục tiêu và người dùng khác nhau thì trải nghiệm cũng cần khác.

### Step 2 — Find and collect visual references

Không tìm một website để copy toàn bộ. Tìm các ví dụ cho từng quyết định thiết kế:

- Reference A: bố cục / layout.
- Reference B: typography / cách dùng chữ.
- Reference C: cách trình bày nội dung hoặc component.
- Reference D (nếu thật sự cần): màu sắc, hình ảnh, texture hoặc motion.

Mỗi reference phải có lý do được lưu:

```text
Reference URL:
What I like:
What exactly should we study?
What I do NOT want to copy:
How it could translate to our product:
```

**Quy tắc chống lướt vô định:** đặt giới hạn 15–20 phút tìm kiếm; lưu tối đa 3–5 reference cho một section. Sau đó dừng tìm và bắt đầu phân tích.

Ưu tiên mở website thật, không chỉ xem thumbnail. Kiểm tra cả desktop lẫn mobile; gallery thường chỉ cho xem một ảnh chụp ở một kích thước.

### Step 3 — Extract the design direction

Từ các reference, rút ra một mini design brief. Không yêu cầu AI “make it like website X”. Mô tả các pattern mà mình thích.

```text
LAYOUT
- Page structure:
- Content width:
- Grid / columns:
- Alignment and whitespace:

VISUAL HIERARCHY
- First thing users should notice:
- Secondary information:
- Primary CTA:

TYPOGRAPHY
- Display / heading style:
- Body text style:
- Labels / metadata:

COLOR & SURFACES
- Background:
- Main text:
- Accent:
- Borders / shadows / texture:

COMPONENTS
- Navigation:
- Buttons:
- Inputs:
- Cards / lists / dialogs:

RESPONSIVE
- Desktop:
- Tablet:
- Mobile:

DO / DON'T
- Keep:
- Avoid:
```

Không cần điền mọi trường nếu section đơn giản. Chỉ ghi những quyết định thực sự quan trọng.

### Step 4 — Inspect before implementing

Yêu cầu AI đọc component và CSS hiện tại trước. AI cần trả lời:

1. Section đang có cấu trúc gì?
2. Phần nào đang ổn và phải giữ?
3. Ba vấn đề thiết kế quan trọng nhất là gì?
4. Những file/component nào sẽ bị ảnh hưởng?
5. Có rủi ro ảnh hưởng navigation, state, data hoặc responsive không?

Chốt phạm vi rồi mới cho AI sửa. Không cần để AI redesign những section ngoài scope.

### Step 5 — Implement a focused change

Chia việc theo thứ tự ưu tiên:

1. **Structure:** layout, grid, content width, alignment.
2. **Hierarchy:** kích thước và thứ tự heading, text, CTA.
3. **Typography:** font, weight, line-height, letter spacing.
4. **Spacing:** margin, padding, gaps, whitespace.
5. **Color & surfaces:** background, contrast, border, shadow, texture.
6. **Details:** hover, focus, transition, decorative details.
7. **Responsive:** kiểm tra và điều chỉnh riêng cho từng breakpoint.

Đừng cố sửa hết trong một patch. Nếu bố cục còn sai thì chưa cần tinh chỉnh icon hay animation.

### Step 6 — Preview and critique

Sau khi implement:

- Mở preview ở kích thước desktop nhất quán.
- Mở preview ở mobile (ít nhất một viewport khoảng 390px).
- Thử các thao tác thật: click, search, mở/đóng modal, đổi năm, navigation.
- So sánh với design brief và reference.

Viết feedback theo cấu trúc:

```text
KEEP
- Những gì đã đúng và không muốn AI thay đổi.

PROBLEM
1. Điều chưa ổn cụ thể.
2. Điều chưa ổn cụ thể.
3. Điều chưa ổn cụ thể.

CHANGE
- Hãy sửa đúng các vấn đề trên.
- Không thay đổi những phần trong KEEP.

VERIFY
- Kiểm tra desktop và mobile.
- Kiểm tra chức năng hiện có.
```

**Tránh feedback mơ hồ:**

| Không nên nói | Nên nói |
|---|---|
| Make it more premium | Heading đang thiếu phân cấp với body; tăng độ tương phản kích thước và giảm số kiểu chữ. |
| Make it cleaner | Có quá nhiều border và card bao quanh; bỏ container ở phần X, giữ đường phân cách mảnh ở phần Y. |
| Make it more modern | CTA chính chưa nổi bật; tăng độ tương phản và khoảng cách với action phụ. |
| Mobile looks bad | Ở 390px, hero vẫn giữ hai cột khiến text quá hẹp; chuyển thành một cột và đặt illustration dưới CTA. |

### Step 7 — Review scorecard

Chấm từng tiêu chí từ 1–5. Đây là công cụ tự đánh giá, không phải thước đo khách quan.

| Tiêu chí | Câu hỏi |
|---|---|
| Visual hierarchy | Nhìn vào có biết điều gì quan trọng nhất không? |
| Layout & spacing | Bố cục có cân đối, có nhịp và có khoảng thở không? |
| Typography | Heading, body và metadata có phân cấp rõ không? |
| Color & contrast | Màu có nhất quán, chữ có dễ đọc không? |
| Consistency | Các section/component có cùng ngôn ngữ thiết kế không? |
| Usability | Nút, form, dialog có dễ hiểu và dễ dùng không? |
| Responsive | Mobile có được thiết kế có chủ đích không? |

Sau khi chấm, chọn **một hoặc hai tiêu chí thấp nhất có ảnh hưởng lớn nhất** cho vòng tiếp theo. Không cần cố nâng mọi điểm lên 5/5.

### Step 8 — Consolidate after 2–3 iterations

Yêu cầu AI dọn dẹp thay vì tiếp tục append CSS:

- Tìm style trùng lặp hoặc bị override.
- Xóa rule không còn dùng.
- Gom màu, font, spacing, radius, shadow thành design tokens.
- Kiểm tra thứ tự media queries và specificity.
- Giữ một nguồn style rõ ràng cho mỗi component.
- Đảm bảo sửa component này không phá section khác.

Sau đó chạy typecheck, test chức năng liên quan và xem lại preview.

### Step 9 — Record what you learned

Mỗi section kết thúc bằng một ghi chú ngắn:

```text
What looked wrong:
What I changed:
Why the change helped:
CSS / frontend concept I learned:
What I would do differently next time:
```

Mục tiêu là tích lũy design judgment, không chỉ tích lũy prompt.

---

## 2. Prompt template dùng với AI coding tools

Điền phần trong ngoặc vuông. Không cần dùng template dài cho mọi thay đổi nhỏ; điều chỉnh độ dài theo độ phức tạp.

```text
CONTEXT
Product: [Tên sản phẩm]
Section: [Section muốn chỉnh]
Target user: [Người dùng chính]

EXPERIENCE GOAL
Users come here to: [...]
I want them to feel: [...]
Primary action: [...]

VISUAL REFERENCES
Reference 1: [URL + điều thích]
Reference 2: [URL + điều thích]
Reference 3: [URL + điều thích]
Do not copy: [những gì cần tránh]

DESIGN DIRECTION
Layout: [...]
Hierarchy: [...]
Typography: [...]
Color and surfaces: [...]
Components: [...]
Mobile behavior: [...]

REQUIRED CHANGES
1. [...]
2. [...]
3. [...]

PRESERVE
- Existing functionality and navigation
- Data structures and stable IDs
- Existing state and API contracts
- Accessibility and keyboard behavior
- Unrelated sections and components

CONSTRAINTS
- Lightweight implementation
- No unnecessary dependencies
- Desktop and mobile both considered
- Do not append endless CSS overrides; consolidate existing styles

ACCEPTANCE CRITERIA
- [...]
- [...]
- [...]

WORKFLOW
1. Inspect the current implementation before editing.
2. Explain the three most important design issues and affected files.
3. Implement only this section and preserve everything listed above.
4. Show desktop and mobile previews.
5. Verify the existing interactions.
6. Report what changed, what passed, and anything not verified.
```

### Prompt ngắn cho vòng refinement

```text
Keep:
- [...]

Problems to fix (only these):
1. [...]
2. [...]
3. [...]

Do not change:
- [...]

After editing, show desktop and mobile previews and verify [...].
```

---

## 3. Nguồn cảm hứng giao diện miễn phí

Phân biệt hai nhu cầu:

- **Inspiration galleries:** xem website thật, học layout, typography, màu và art direction.
- **Design/template communities:** xem file thiết kế, UI kit, component và template có thể remix.

“Free to browse” không đồng nghĩa mọi template, asset hay quyền sử dụng đều miễn phí. Luôn xem license/điều kiện của từng resource trước khi tải, remix hoặc dùng trong sản phẩm.

### A. Ưu tiên bookmark — gallery xem website thật

| Nguồn | Dùng để làm gì | Cách tìm hiệu quả |
|---|---|---|
| [SiteInspire](https://www.siteinspire.com/websites) | Gallery website được tuyển chọn; có nhóm Typographic, Minimal, Grid Layout, Unusual Layout, Design & Art Direction. | Bắt đầu với Typographic, Minimal, Grid Layout và Art. |
| [Httpster](https://httpster.net/) | Nhiều website thật, lọc theo style và loại nội dung. | Thử Minimal, Grid, Illustrative, Interactive, Print, Typographic; hoặc Application/Software, Culture, Education, Magazine. |
| [Minimal Gallery](https://minimal.gallery/) | Website tối giản, portfolio, typography và giao diện có nhịp nhẹ nhàng. | Lọc theo Portfolio, Personal, Software, Education, Blog, Museum & Gallery hoặc One page. |
| [One Page Love](https://onepagelove.com/) | Landing page một trang, section patterns và typeface. | Dùng khi cần nghiên cứu hero, social proof, FAQ, pricing, footer hoặc CTA. |
| [Recent](https://recent.design/) | Feed tuyển chọn website và digital product; kế thừa hướng curation của Godly nhưng mở rộng hơn. | Dùng để tìm những hướng art direction mới, cách dùng chữ, hình và motion. |

**Bộ ba nên bắt đầu:** SiteInspire + Httpster + One Page Love. Ba nguồn này đủ để tìm website tổng thể, bố cục đa dạng và pattern của từng section mà không phải mở quá nhiều tab.

### B. Gallery thiên về ý tưởng táo bạo

| Nguồn | Dùng khi nào | Lưu ý |
|---|---|---|
| [Godly](https://godly.design/sites/) | Muốn xem website có visual mạnh, layout táo bạo và tương tác đáng chú ý. | Lấy ý tưởng, đừng mặc định phải dùng animation phức tạp. Recent là feed mở rộng kế thừa Godly. |
| [Awwwards](https://www.awwwards.com/websites/) | Muốn nghiên cứu art direction, animation, typography và những website được đánh giá cao. | Nhiều ví dụ là showcase giàu hiệu ứng; học một pattern nhỏ thay vì copy độ phức tạp. |

### C. Template/community — học từ file và ví dụ có thể mở

| Nguồn | Dùng để làm gì | Free note |
|---|---|---|
| [Figma Community](https://www.figma.com/community) | UI kits, wireframes, website templates, component và design files để xem cách designer tổ chức layer/variant. | Figma có Starter miễn phí; quyền dùng từng file phụ thuộc license/điều kiện của người tạo. |
| [Framer — Free Templates](https://www.framer.com/marketplace/templates/explore/free/) | Xem landing page, portfolio, SaaS, publishing, education và nhiều layout hoàn chỉnh. | Bộ lọc Free có sẵn; việc remix/chỉnh sửa có thể cần tài khoản Framer. |
| [Made in Webflow](https://webflow.com/made-in-webflow) | Xem website do cộng đồng build; học cấu trúc section và cách triển khai tương tác. | Có bộ lọc Cloneable sites; chỉ clone khi site được đánh dấu phù hợp và điều kiện cho phép. |

### D. Dùng nguồn nào cho từng loại vấn đề?

| Đang cần tìm... | Mở nguồn trước |
|---|---|
| Toàn bộ website có art direction đẹp | SiteInspire, Recent, Minimal Gallery |
| Layout lạ hoặc editorial/asymmetric | Httpster, SiteInspire, Recent |
| Hero section | One Page Love, Framer Free Templates, Made in Webflow |
| Pricing, FAQ, testimonial, footer | One Page Love (Page Sections), Httpster |
| Typography và cách dùng chữ | SiteInspire (Typographic), Httpster (Typographic), Recent |
| UI kit, component, wireframe | Figma Community |
| Motion/interaction | Godly, Awwwards, Made in Webflow |
| Website sản phẩm/SaaS | Made in Webflow, Framer templates, SiteInspire |

---

## 4. Cách tìm inspiration mà không bị FOMO

### Phiên tìm kiếm 20 phút

1. **2 phút — xác định vấn đề:** hôm nay tìm layout, typography hay component nào?
2. **10 phút — duyệt gallery:** chỉ mở 1–2 nguồn liên quan.
3. **5 phút — mở website thật:** kiểm tra desktop và mobile, xem cách section hoạt động.
4. **3 phút — ghi pattern:** lưu tối đa 3 reference và ghi lý do thích.

Nếu chưa có reference hợp, đổi keyword hoặc category một lần; không kéo dài buổi tìm kiếm vô hạn.

### Keyword gợi ý để tìm đúng loại giao diện

- Editorial website design
- Typographic website design
- Japanese stationery editorial website
- Digital archive website design
- Museum website design
- Independent magazine website
- Education SaaS dashboard
- Learning platform dashboard UI
- Minimal product interface
- Asymmetric grid website
- Paper texture web design

Keyword chỉ là điểm bắt đầu. Quan trọng vẫn là phân tích pattern cụ thể sau khi tìm được ví dụ.

### Cách lưu một reference tốt

Không chỉ lưu screenshot. Hãy ghi:

- URL website thật.
- Screenshot desktop và mobile.
- Section được tham khảo.
- Pattern cụ thể mình muốn học.
- Điều không muốn copy.
- Ý tưởng sẽ điều chỉnh để hợp sản phẩm.

---

## 5. UI Design Lab cho Our Class

Luyện từng khu vực, không redesign cả site trong một lượt.

| Lab | Trọng tâm cần luyện | Câu hỏi chính |
|---|---|---|
| 01 — Home | Hero composition, visual hierarchy, typography, whitespace | Người xem có hiểu sản phẩm và biết bước tiếp theo không? |
| 02 — Classroom | Spatial layout, seat map, responsive, selected states | Lớp học có dễ hiểu và dễ tương tác trên điện thoại không? |
| 03 — Profile | Information hierarchy, portrait, modal UX | Người dùng có đọc profile nhanh và cảm thấy đây là một trang cá nhân không? |
| 04 — Memories & Albums | Editorial layout, gallery, captions, visual storytelling | Timeline và album có tạo cảm giác đang xem lại kỷ niệm không? |
| 05 — Our People & Final Chapter | Directory, search, content hierarchy, shared patterns | Tìm người có dễ không và đoạn kết có tạo được cảm xúc không? |
| 06 — Design system cleanup | Tokens, buttons, inputs, spacing, typography, responsive rules | Các section có thật sự dùng chung một hệ thống thiết kế không? |

Mỗi lab phải kết thúc bằng:

- Screenshot trước/sau.
- Design brief đã chốt.
- Scorecard.
- 3–5 dòng “what I learned”.
- Checkpoint/commit sau khi xác nhận chức năng không bị hỏng.

---

## 6. Những kiến thức frontend nên học song song

Không cần chuyển thành frontend specialist. Học đủ để điều khiển đầu ra:

| Chủ đề | Mức cần đạt |
|---|---|
| Flexbox | Hiểu trục chính/phụ, align, justify, gap và khi nào dùng flex. |
| CSS Grid | Hiểu columns, rows, minmax, repeat và responsive grid. |
| Box model | Phân biệt content, padding, border, margin. |
| Sizing | Hiểu width, max-width, min-height, %, rem, vw và overflow. |
| Typography | Hiểu font family, size, weight, line-height, letter spacing. |
| Responsive | Hiểu breakpoint, mobile-first và layout thay đổi theo viewport. |
| Components | Hiểu props, state, variants và tái sử dụng component. |
| Design tokens | Hiểu vì sao màu, spacing, radius và typography nên có nguồn thống nhất. |

Mỗi lần AI sửa giao diện, hỏi thêm:

1. CSS rule nào quyết định phần thay đổi này?
2. Vì sao chọn Grid/Flex ở đây?
3. Mobile khác desktop ở đâu?
4. Nếu đổi max-width/gap/breakpoint thì điều gì sẽ xảy ra?

---

## 7. Definition of done cho một vòng UI

Không cần giao diện hoàn hảo tuyệt đối. Một vòng được coi là đạt khi:

- Mục đích và primary action rõ.
- Bố cục phù hợp với brief.
- Typography và spacing có hierarchy.
- Các component nhất quán với design direction.
- Desktop và mobile đều có chủ đích.
- Chức năng hiện có vẫn hoạt động.
- Không có lỗi tràn ngang hoặc điều khiển khó dùng trong các viewport đã kiểm tra.
- CSS không bị thêm override vô tội vạ.
- Mình giải thích được ít nhất một quyết định thiết kế vừa thực hiện.

**Câu nhắc trước mỗi lần build:** Chậm hơn một chút ở khâu định hướng để tiết kiệm nhiều vòng sửa sai về sau.

---

## 8. Quick start — lần làm việc tiếp theo

Bắt đầu bằng **Lab 01 — Home**:

1. Chụp screenshot hiện tại ở desktop và mobile.
2. Viết mục đích, cảm giác và hành động chính của Home.
3. Dành 15–20 phút trên SiteInspire, Httpster hoặc Recent để tìm 3 reference.
4. Phân tích điều thích từ từng reference.
5. Viết mini design brief.
6. Yêu cầu AI audit Home và liệt kê ba vấn đề lớn nhất — chưa cho sửa code ngay.
7. Duyệt vấn đề, chọn một mục tiêu lớn nhất, rồi mới implement.
8. Xem preview, feedback cụ thể và lặp lại.

**Đừng bắt đầu bằng “make it beautiful”. Bắt đầu bằng “đây là trải nghiệm tôi muốn tạo ra, đây là những gì tôi thích, và đây là điều hiện tại chưa đạt”.**

---

## Sources checked

Các trang dưới đây được kiểm tra vào **26/12/2026**. Tình trạng miễn phí, quyền remix và giới hạn tài khoản có thể thay đổi; kiểm tra điều kiện của resource cụ thể trước khi dùng.

- Httpster — https://httpster.net/ (gallery có bộ lọc style và type; trang hiển thị hàng nghìn website).
- SiteInspire — https://www.siteinspire.com/websites (gallery có nhóm Typographic, Minimal, Grid Layout, Unusual Layout, Art và nhiều loại website).
- Minimal Gallery — https://minimal.gallery/ (gallery tuyển chọn, nhiều category và cập nhật thường xuyên).
- One Page Love — https://onepagelove.com/ (website một trang, page sections, templates và typefaces; một số template có phí).
- Recent — https://recent.design/ (trang giới thiệu nói Recent thay thế hướng curation Godly cũ và mở rộng sang digital work).
- Godly — https://godly.design/sites/ (gallery website/design mang tính khám phá và visual mạnh).
- Awwwards — https://www.awwwards.com/websites/ (gallery website được đánh giá; phù hợp nghiên cứu art direction và motion).
- Figma Community — https://www.figma.com/community (Figma Community có design resources, UI kits, wireframes và website templates; Figma Starter có quyền truy cập miễn phí giới hạn).
- Framer Free Templates — https://www.framer.com/marketplace/templates/explore/free/ (marketplace có bộ lọc Free).
- Made in Webflow — https://webflow.com/made-in-webflow (website cộng đồng; có thể lọc các site có thể clone).

