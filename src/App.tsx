import { useState, useCallback } from 'react';
import { Beaker, Atom, ArrowRight, Sparkles, Copy, Trash2, Lightbulb, Check, X } from 'lucide-react';

// Types
interface BalanceStep {
  step: number;
  description: string;
  equation: string;
}

interface BalanceResult {
  original: string;
  balanced: string;
  isBalanced: boolean;
  steps: BalanceStep[];
  elements: string[];
  error?: string;
}

// Chemical equation parser and balancer
class ChemicalBalancer {
  // Parse element with optional subscript
  parseFormula(formula: string): Map<string, number> {
    const elements = new Map<string, number>();
    let i = 0;
    
    while (i < formula.length) {
      if (formula[i] === '(') {
        // Find matching parenthesis
        let j = i + 1;
        let depth = 1;
        while (j < formula.length && depth > 0) {
          if (formula[j] === '(') depth++;
          if (formula[j] === ')') depth--;
          j++;
        }
        const inside = formula.slice(i + 1, j - 1);
        const multiplier = this.readNumber(formula.slice(j));
        const parsed = this.parseFormula(inside);
        
        parsed.forEach((count, elem) => {
          elements.set(elem, (elements.get(elem) || 0) + count * multiplier);
        });
        i = j + this.getNumberLength(multiplier);
      } else if (/[A-Z]/.test(formula[i])) {
        let element = formula[i];
        i++;
        while (i < formula.length && /[a-z]/.test(formula[i])) {
          element += formula[i];
          i++;
        }
        const count = this.readNumber(formula.slice(i));
        elements.set(element, (elements.get(element) || 0) + count);
        i += this.getNumberLength(count);
      } else {
        i++;
      }
    }
    
    return elements;
  }

  readNumber(formula: string): number {
    let num = '';
    while (/[0-9]/.test(formula[0])) {
      num += formula[0];
      formula = formula.slice(1);
    }
    return num ? parseInt(num) : 1;
  }

  getNumberLength(num: number): number {
    return num > 1 ? num.toString().length : 0;
  }

  // Split equation into reactants and products
  splitEquation(equation: string): string[] {
    const sides = equation.split('→').map(s => s.trim());
    if (sides.length !== 2) {
      throw new Error('Phương trình phải có dạng: chất phản ứng → sản phẩm');
    }
    
    const parseSide = (side: string): string[] => {
      return side.split('+').map(s => s.trim()).filter(s => s.length > 0);
    };
    
    return [...parseSide(sides[0]), '→', ...parseSide(sides[1])];
  }

  // Get all unique elements
  getAllElements(parts: string[]): string[] {
    const elements = new Set<string>();
    parts.forEach(part => {
      if (part !== '+' && part !== '→') {
        const parsed = this.parseFormula(part);
        parsed.forEach((_, elem) => elements.add(elem));
      }
    });
    return Array.from(elements).sort();
  }

  // Build coefficient matrix
  buildMatrix(parts: string[], elements: string[]): number[][] {
    const matrix: number[][] = [];
    
    elements.forEach(elem => {
      const row: number[] = [];
      parts.forEach(part => {
        if (part === '+' || part === '→') {
          row.push(0);
        } else {
          const parsed = this.parseFormula(part);
          // Reactants (before →) have negative coefficient in balance equation
          const sign = parts.indexOf('→') > parts.indexOf(part) ? 1 : -1;
          row.push(sign * (parsed.get(elem) || 0));
        }
      });
      matrix.push(row);
    });
    
    return matrix;
  }

  // Gaussian elimination to find solution
  gaussianElimination(matrix: number[][], _elements: string[]): number[] {
    const m = matrix.length;
    const n = matrix[0].length;
    const augmented = matrix.map(row => [...row, 0]);
    
    // Forward elimination
    for (let col = 0; col < Math.min(m, n); col++) {
      // Find pivot
      let maxRow = col;
      for (let row = col + 1; row < m; row++) {
        if (Math.abs(augmented[row][col]) > Math.abs(augmented[maxRow][col])) {
          maxRow = row;
        }
      }
      
      // Swap rows
      [augmented[col], augmented[maxRow]] = [augmented[maxRow], augmented[col]];
      
      if (Math.abs(augmented[col][col]) < 1e-10) continue;
      
      // Eliminate
      for (let row = col + 1; row < m; row++) {
        const factor = augmented[row][col] / augmented[col][col];
        for (let j = col; j <= n; j++) {
          augmented[row][j] -= factor * augmented[col][j];
        }
      }
    }
    
    // Back substitution to find free variable solution
    const solution = new Array(n).fill(1);
    
    // Find a particular solution
    for (let row = m - 1; row >= 0; row--) {
      let pivotCol = -1;
      for (let col = 0; col < n; col++) {
        if (Math.abs(augmented[row][col]) > 1e-10) {
          pivotCol = col;
          break;
        }
      }
      
      if (pivotCol === -1) continue;
      
      let sum = 0;
      for (let col = pivotCol + 1; col < n; col++) {
        sum += augmented[row][col] * solution[col];
      }
      solution[pivotCol] = -sum / augmented[row][pivotCol];
    }
    
    return solution;
  }

  // Find LCM of array
  lcm(arr: number[]): number {
    const abs = arr.map(Math.abs);
    return abs.reduce((a, b) => (a * b) / this.gcd(a, b));
  }

  gcd(a: number, b: number): number {
    return b === 0 ? a : this.gcd(b, a % b);
  }

  // Balance the equation
  balance(equation: string): BalanceResult {
    try {
      const normalized = equation.replace(/=/g, '→').trim();
      const parts = this.splitEquation(normalized);
      const elements = this.getAllElements(parts);
      
      if (elements.length === 0) {
        throw new Error('Không tìm thấy nguyên tố hóa học nào');
      }
      
      const matrix = this.buildMatrix(parts, elements);
      const solution = this.gaussianElimination(matrix, elements);
      
      // Convert to fractions and find LCM to get integers
      const denominators = solution.map(s => {
        if (Math.abs(s) < 1e-10) return 1;
        // Find denominator by converting to string fraction
        let d = 1;
        const str = s.toFixed(10);
        let decimals = 0;
        while (decimals < 10 && str[str.length - 1 - decimals] === '0') decimals++;
        if (decimals < 10) {
          const denominator = Math.pow(10, decimals + 1);
          const numerator = Math.round(Math.abs(s) * denominator);
          d = denominator / this.gcd(numerator, denominator);
        }
        return d;
      });
      
      const lcmValue = this.lcm(denominators.filter(d => d > 0));
      let coefficients = solution.map(s => Math.abs(Math.round(s * lcmValue)));
      
      // Ensure all coefficients are positive
      const minCoef = Math.min(...coefficients);
      if (minCoef > 0) {
        coefficients = coefficients.map(c => c / minCoef);
      }
      
      // GCD reduction
      const gcdAll = coefficients.reduce((a, b) => this.gcd(a, b));
      if (gcdAll > 1) {
        coefficients = coefficients.map(c => c / gcdAll);
      }
      
      // Verify balance
      const verified = this.verifyBalance(parts, coefficients);
      if (!verified) {
        throw new Error('Không thể cân bằng phương trình này');
      }
      
      // Build balanced equation string
      const balancedEquation = this.buildEquation(parts, coefficients);
      
      // Generate steps
      const steps = this.generateSteps(parts, coefficients, elements);
      
      return {
        original: equation,
        balanced: balancedEquation,
        isBalanced: true,
        steps,
        elements
      };
      
    } catch (error) {
      return {
        original: equation,
        balanced: '',
        isBalanced: false,
        steps: [],
        elements: [],
        error: error instanceof Error ? error.message : 'Lỗi không xác định'
      };
    }
  }

  verifyBalance(parts: string[], coefficients: number[]): boolean {
    const leftElements = new Map<string, number>();
    const rightElements = new Map<string, number>();
    
    parts.forEach((part, idx) => {
      if (part !== '+' && part !== '→') {
        const parsed = this.parseFormula(part);
        const coef = coefficients[idx] || 1;
        
        parsed.forEach((count, elem) => {
          if (parts.indexOf('→') > idx) {
            // Product
            rightElements.set(elem, (rightElements.get(elem) || 0) + count * coef);
          } else {
            // Reactant
            leftElements.set(elem, (leftElements.get(elem) || 0) + count * coef);
          }
        });
      }
    });
    
    const allElements = new Set([...leftElements.keys(), ...rightElements.keys()]);
    for (const elem of allElements) {
      if ((leftElements.get(elem) || 0) !== (rightElements.get(elem) || 0)) {
        return false;
      }
    }
    return true;
  }

  buildEquation(parts: string[], coefficients: number[]): string {
    const sides = [[], [] as string[]];
    let currentSide = 0;
    
    parts.forEach((part, idx) => {
      if (part === '→') {
        currentSide = 1;
      } else if (part !== '+') {
        const coef = coefficients[idx] || 1;
        sides[currentSide].push(`${coef > 1 ? coef : ''}${part}`);
      }
    });
    
    return `${sides[0].join(' + ')} → ${sides[1].join(' + ')}`;
  }

  generateSteps(parts: string[], coefficients: number[], elements: string[]): BalanceStep[] {
    const steps: BalanceStep[] = [];
    
    steps.push({
      step: 1,
      description: 'Xác định các nguyên tố trong phương trình',
      equation: `Các nguyên tố: ${elements.join(', ')}`
    });
    
    const reactantIdx = parts.slice(0, parts.indexOf('→')).filter(p => p !== '+');
    const productIdx = parts.slice(parts.indexOf('→') + 1).filter(p => p !== '+');
    
    steps.push({
      step: 2,
      description: 'Đếm số nguyên tử mỗi nguyên tố ở hai vế',
      equation: `Vế trái: ${reactantIdx.join(' + ')}\nVế phải: ${productIdx.join(' + ')}`
    });
    
    steps.push({
      step: 3,
      description: 'Thiết lập hệ phương trình cân bằng',
      equation: elements.map((el) => {
        let left = 0, right = 0;
        
        parts.forEach((part, idx) => {
          if (part !== '+' && part !== '→') {
            const parsed = this.parseFormula(part);
            const count = parsed.get(el) || 0;
            const coef = coefficients[idx] || 1;
            
            if (parts.indexOf('→') > idx) {
              right += count * coef;
            } else {
              left += count * coef;
            }
          }
        });
        
        return `${el}: ${left} = ${right}`;
      }).join('\n')
    });
    
    steps.push({
      step: 4,
      description: 'Tìm hệ số cân bằng',
      equation: `Hệ số: ${coefficients.filter(c => c).join(' : ')}`
    });
    
    steps.push({
      step: 5,
      description: 'Phương trình cân bằng hoàn chỉnh',
      equation: this.buildEquation(parts, coefficients)
    });
    
    return steps;
  }
}

// Example equations
const examples = [
  { label: 'Đốt cháy Metan', equation: 'CH4 + O2 → CO2 + H2O' },
  { label: 'Tổng hợp Nước', equation: 'H2 + O2 → H2O' },
  { label: 'Sắt gỉ', equation: 'Fe + O2 → Fe2O3' },
  { label: 'Quang hợp', equation: 'CO2 + H2O → C6H12O6 + O2' },
  { label: 'Khí amoniac', equation: 'N2 + H2 → NH3' },
  { label: 'Đá vôi', equation: 'CaCO3 → CaO + CO2' },
  { label: 'Natri + Nước', equation: 'Na + H2O → NaOH + H2' },
  { label: 'Nhôm cháy', equation: 'Al + O2 → Al2O3' },
];

// Floating molecule component
const FloatingMolecule = ({ delay, x, y, size }: { delay: number; x: string; y: string; size: number }) => (
  <div
    className="absolute pointer-events-none opacity-10"
    style={{
      left: x,
      top: y,
      animationDelay: `${delay}s`,
      animation: `float ${10 + delay}s ease-in-out infinite`
    }}
  >
    <Atom size={size} className="text-cyan-400" />
  </div>
);

// Format subscript in chemical formulas
const FormatFormula = ({ formula }: { formula: string }) => {
  const parts = formula.split(/(\d+)/);
  
  return (
    <span className="inline-formula">
      {parts.map((part, i) => (
        /\d+/.test(part) ? (
          <sub key={i} className="text-cyan-300 font-normal">{part}</sub>
        ) : (
          <span key={i}>{part}</span>
        )
      ))}
    </span>
  );
};

function App() {
  const [input, setInput] = useState('');
  const [result, setResult] = useState<BalanceResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showExamples, setShowExamples] = useState(true);

  const balancer = useCallback(() => new ChemicalBalancer(), []);

  const handleBalance = useCallback(() => {
    if (!input.trim()) return;
    
    setIsLoading(true);
    setResult(null);
    
    // Simulate a brief delay for effect
    setTimeout(() => {
      const balanceResult = balancer().balance(input.trim());
      setResult(balanceResult);
      setIsLoading(false);
      setShowExamples(false);
    }, 500);
  }, [input, balancer]);

  const handleExample = (equation: string) => {
    setInput(equation);
    setResult(null);
    setShowExamples(false);
  };

  const handleClear = () => {
    setInput('');
    setResult(null);
    setShowExamples(true);
  };

  const handleCopy = () => {
    if (result?.balanced) {
      navigator.clipboard.writeText(result.balanced);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleBalance();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-slate-100 font-inter relative overflow-hidden">
      {/* Background decorations */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        {[...Array(8)].map((_, i) => (
          <FloatingMolecule
            key={i}
            delay={i * 1.5}
            x={`${10 + i * 12}%`}
            y={`${5 + (i % 4) * 25}%`}
            size={20 + (i % 3) * 10}
          />
        ))}
        
        {/* Hexagon patterns */}
        <div className="absolute top-20 left-10 w-64 h-64 bg-cyan-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl" />
      </div>

      {/* Main content */}
      <div className="relative z-10 container mx-auto px-4 py-8 max-w-5xl">
        {/* Header */}
        <header className="text-center mb-12">
          <div className="inline-flex items-center gap-4 mb-4">
            <div className="relative">
              <Beaker className="w-14 h-14 text-cyan-400" />
              <Sparkles className="w-6 h-6 text-yellow-400 absolute -top-2 -right-2 animate-pulse" />
            </div>
            <h1 className="font-orbitron text-4xl md:text-5xl font-bold bg-gradient-to-r from-cyan-400 via-blue-400 to-cyan-400 bg-clip-text text-transparent">
              Hóa Cân Bằng
            </h1>
          </div>
          <p className="text-slate-400 text-lg">Công cụ cân bằng phương trình hóa học thông minh</p>
        </header>

        {/* Input Section */}
        <div className="bg-slate-800/50 backdrop-blur-xl rounded-3xl p-6 md:p-8 mb-8 border border-slate-700/50 shadow-2xl shadow-cyan-500/5">
          <label className="block text-sm font-medium text-slate-300 mb-3 flex items-center gap-2">
            <Atom className="w-4 h-4 text-cyan-400" />
            Nhập phương trình hóa học chưa cân bằng
          </label>
          
          <div className="relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="VD: CH4 + O2 → CO2 + H2O"
              className="w-full bg-slate-900/50 border border-slate-600/50 rounded-2xl px-6 py-5 text-xl font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all duration-300"
            />
            {input && (
              <button
                onClick={handleClear}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-red-400 transition-colors"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-4 mt-6">
            <button
              onClick={handleBalance}
              disabled={!input.trim() || isLoading}
              className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 disabled:from-slate-600 disabled:to-slate-600 text-white font-semibold py-4 px-8 rounded-xl transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] disabled:scale-100 shadow-lg shadow-cyan-500/25 disabled:shadow-none flex items-center justify-center gap-3"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Đang cân bằng...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Cân Bằng Phương Trình
                </>
              )}
            </button>
          </div>

          {/* Hints */}
          <div className="mt-4 text-sm text-slate-500 flex items-center gap-2">
            <span>Nhấn Enter để cân bằng nhanh</span>
            <span>•</span>
            <span>Sử dụng → hoặc = để phân tách chất phản ứng và sản phẩm</span>
          </div>
        </div>

        {/* Examples Section */}
        {showExamples && (
          <div className="mb-8 animate-fade-in">
            <h3 className="text-sm font-medium text-slate-400 mb-4 flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-yellow-400" />
              Ví dụ nhanh - Click để thử
            </h3>
            <div className="flex flex-wrap gap-3">
              {examples.map((ex, i) => (
                <button
                  key={i}
                  onClick={() => handleExample(ex.equation)}
                  className="group bg-slate-800/50 hover:bg-slate-700/50 border border-slate-700/50 hover:border-cyan-500/30 rounded-xl px-4 py-2 text-sm transition-all duration-200 hover:scale-105"
                >
                  <span className="text-slate-400 group-hover:text-cyan-400 transition-colors">{ex.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Result Section */}
        {result && (
          <div className="space-y-6 animate-fade-in">
            {result.isBalanced ? (
              <>
                {/* Success Card */}
                <div className="bg-gradient-to-br from-emerald-900/20 to-cyan-900/20 backdrop-blur-xl rounded-3xl p-6 md:p-8 border border-emerald-500/30 shadow-xl">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-emerald-500/20 p-2 rounded-lg">
                        <Check className="w-6 h-6 text-emerald-400" />
                      </div>
                      <h2 className="text-xl font-semibold text-emerald-400">Cân bằng thành công!</h2>
                    </div>
                    <button
                      onClick={handleCopy}
                      className="flex items-center gap-2 px-4 py-2 bg-slate-700/50 hover:bg-slate-600/50 rounded-lg transition-colors"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-400" />
                          <span className="text-emerald-400">Đã sao chép!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>Sao chép</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Balanced Equation Display */}
                  <div className="bg-slate-900/50 rounded-2xl p-6 mb-6">
                    <div className="text-sm text-slate-400 mb-2">Phương trình cân bằng</div>
                    <div className="text-2xl md:text-3xl font-mono text-center">
                      <FormatFormula formula={result.balanced} />
                    </div>
                  </div>

                  {/* Element Summary */}
                  <div className="flex flex-wrap gap-2 justify-center">
                    {result.elements.map((el, i) => (
                      <span key={i} className="bg-cyan-500/10 text-cyan-300 px-3 py-1 rounded-full text-sm font-medium border border-cyan-500/20">
                        {el}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Steps Card */}
                <div className="bg-slate-800/50 backdrop-blur-xl rounded-3xl p-6 md:p-8 border border-slate-700/50">
                  <h3 className="text-lg font-semibold mb-6 flex items-center gap-3">
                    <div className="bg-cyan-500/20 p-2 rounded-lg">
                      <ArrowRight className="w-5 h-5 text-cyan-400" />
                    </div>
                    Các bước cân bằng
                  </h3>
                  
                  <div className="space-y-4">
                    {result.steps.map((step, i) => (
                      <div
                        key={step.step}
                        className="bg-slate-900/50 rounded-xl p-5 border border-slate-700/30 animate-fade-in"
                        style={{ animationDelay: `${i * 100}ms` }}
                      >
                        <div className="flex items-start gap-4">
                          <div className="flex-shrink-0 w-8 h-8 bg-cyan-500/20 rounded-full flex items-center justify-center text-cyan-400 font-semibold text-sm">
                            {step.step}
                          </div>
                          <div className="flex-1">
                            <p className="text-slate-200 font-medium mb-2">{step.description}</p>
                            <pre className="text-slate-400 text-sm font-mono whitespace-pre-wrap bg-slate-800/50 rounded-lg p-3">
                              {step.equation}
                            </pre>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              /* Error Card */
              <div className="bg-red-900/20 backdrop-blur-xl rounded-3xl p-6 md:p-8 border border-red-500/30">
                <div className="flex items-center gap-3 mb-4">
                  <div className="bg-red-500/20 p-3 rounded-lg">
                    <X className="w-8 h-8 text-red-400" />
                  </div>
                  <h2 className="text-xl font-semibold text-red-400">Không thể cân bằng</h2>
                </div>
                <p className="text-slate-300 bg-slate-900/50 rounded-xl p-4">
                  {result.error}
                </p>
                <div className="mt-4 text-sm text-slate-400">
                  <strong>Mẹo:</strong> Kiểm tra lại công thức hóa học và đảm bảo sử dụng ký hiệu nguyên tố chính xác (VD: Fe, Ca, Na)
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <footer className="mt-16 text-center text-slate-500 text-sm">
          <p>Được phát triển với ❤️ cho môn Hóa học</p>
          <p className="mt-1">Hỗ trợ các loại phương trình: phản ứng hóa hợp, phân hủy, thế, oxi hóa-khử...</p>
        </footer>
      </div>

      {/* CSS for animations */}
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(180deg); }
        }
        
        .animate-fade-in {
          animation: fadeIn 0.5s ease-out forwards;
        }
        
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        .font-orbitron {
          font-family: 'Orbitron', sans-serif;
        }
        
        .font-inter {
          font-family: 'Inter', sans-serif;
        }
        
        .font-mono {
          font-family: 'Monaco', 'Consolas', monospace;
        }
      `}</style>
    </div>
  );
}

export default App;
