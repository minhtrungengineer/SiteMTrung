# Chemical Equation Balancer - Hóa Cân Bằng

## Concept & Vision

Một ứng dụng cân bằng phương trình hóa học với giao diện mang phong cách phòng thí nghiệm hiện đại kết hợp yếu tố khoa học và công nghệ. Ứng dụng mang lại trải nghiệm như đang làm việc trong một phòng thí nghiệm số, với các hiệu ứng molecular và animation mượt mà.

## Design Language

### Aesthetic Direction
- Scientific lab aesthetic với gradient xanh lam-cyan, gợi liên tưởng đến dung dịch hóa chất
- Molecular patterns và hexagonal shapes như điểm nhấn trang trí
- Glassmorphism effects cho các card và panel

### Color Palette
- Primary: `#0ea5e9` (Sky blue - màu chính của ứng dụng)
- Secondary: `#06b6d4` (Cyan - màu phụ)
- Accent: `#22d3ee` (Electric cyan - cho các hiệu ứng hover)
- Background: `#0f172a` → `#1e293b` (Dark gradient)
- Surface: `rgba(255, 255, 255, 0.05)` (Glass panels)
- Text Primary: `#f1f5f9`
- Text Secondary: `#94a3b8`
- Success: `#10b981` (Khi cân bằng thành công)
- Error: `#ef4444`

### Typography
- Heading: "Orbitron" - futuristic, scientific feel
- Body: "Inter" - clean, readable
- Chemical formulas: monospace style

### Motion Philosophy
- Floating molecules animation ở background
- Smooth transitions khi hiển thị kết quả (300ms ease-out)
- Pulse animation cho các button khi hover
- Typing effect cho step-by-step explanation

## Layout & Structure

### Main Layout
1. **Header** - Logo và tiêu đề ứng dụng với animation
2. **Input Section** - Ô nhập phương trình với placeholder gợi ý
3. **Control Buttons** - Nút cân bằng và nút xóa
4. **Result Panel** - Hiển thị phương trình đã cân bằng với formatting đẹp
5. **Steps Panel** - Hiển thị các bước cân bằng chi tiết
6. **Examples Section** - Các ví dụ mẫu để người dùng thử

### Responsive Strategy
- Desktop: Full layout với side panels
- Tablet/Mobile: Stacked layout, collapsible sections

## Features & Interactions

### Core Features
1. **Equation Input**: Nhập phương trình hóa học chưa cân bằng
2. **Auto Balance**: Tự động cân bằng phương trình
3. **Step Display**: Hiển thị từng bước cân bằng
4. **Example Library**: Các ví dụ phổ biến có sẵn
5. **Copy Result**: Copy phương trình đã cân bằng

### Balancing Algorithm
- Parse chemical formulas (elements, subscripts, parentheses)
- Build matrix cho hệ phương trình tuyến tính
- Giải hệ phương trình bằng Gaussian elimination
- Tìm bội số chung nhỏ nhất để có hệ số nguyên

### Interaction Details
- Input: Real-time validation, highlight errors
- Balance Button: Loading state, success/error feedback
- Examples: Click to auto-fill input
- Copy: Toast notification when copied

## Component Inventory

### Input Field
- States: default, focus, error, success
- Large, centered text input
- Chemical notation support (subscripts tự động format)

### Balance Button
- Gradient background
- Hover: glow effect + scale(1.02)
- Loading: spinner animation
- Success: pulse green

### Result Card
- Glass morphism background
- Animated reveal
- Color-coded elements
- Subscript formatting

### Step Cards
- Numbered steps
- Fade-in animation
- Compact layout

### Example Pills
- Rounded tags
- Hover: background shift
- Click: ripple effect

## Technical Approach

### Stack
- React 18 + TypeScript
- Tailwind CSS
- Vite

### Algorithm Implementation
1. Tokenizer: Parse equation string thành tokens (element, number, parenthesis)
2. Matrix Builder: Tạo ma trận từ các phần tử
3. Gaussian Elimination: Giải hệ phương trình
4. LCM Calculator: Tìm bội chung nhỏ nhất cho hệ số
5. Formatter: Format kết quả đẹp

### Data Model
```typescript
interface ChemicalEquation {
  original: string;
  balanced: string;
  isBalanced: boolean;
  steps: BalanceStep[];
  elements: string[];
}

interface BalanceStep {
  step: number;
  description: string;
  equation: string;
}
```
