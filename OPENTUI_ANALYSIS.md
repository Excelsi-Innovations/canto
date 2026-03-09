# @opentui/react - Análise de Problemas

## Resumo Executivo

O repositório usa `@opentui/react` para componentes de TUI (Terminal UI). O erro ocorre porque o componente `<Text>` da OpenTUI não aceita valores que não sejam:
- `string` primitivo
- React elements válidos (outros componentes)

Mas está recebendo:
- Resultado de `String()` em valores que já são strings
- Resultado de `.toFixed()` (que retorna string)
- Resultado de `createBar()` (função que retorna string)

## O Problema

### Tipo de Erro: `children` Inválido

O arquivo `chunk-9gg102mq.js:444:15` é o bundle compilado da OpenTUI que valida o tipo de children do componente `<Text>`.

**O padrão problemático:**
```tsx
<Text>{String(someValue)}</Text>        // ❌ String() envolvendo já string
<Text>{value.toFixed(1)}</Text>         // ❌ Retorna string primitiva
<Text>{createBar(...)}</Text>           // ❌ Retorna string
```

O componente `<Text>` da OpenTUI espera:
```tsx
<Text>string literal</Text>             // ✓ OK
<Text>{stringVariable}</Text>           // ✓ OK
<Text>{<Text>nested</Text>}</Text>      // ✓ OK (React element)
```

## Arquivos Problemáticos Encontrados

### 1. **ModernHeader.tsx** (CRÍTICO - 5 ocorrências)
Caminho: `src/cli/components/opentui/dashboard/ModernHeader.tsx`

**Linhas problemáticas:**
- Linha 102: `{String(cpuBar)}` - cpuBar é string retornada de `createBar()`
- Linha 106: `{String(formatCPU(...))}` - formatCPU retorna string
- Linha 125: `{String(memoryBar)}` - memoryBar é string retornada de `createBar()`
- Linha 129: `{String(memPercent)}` - memPercent é string (resultado de `.toFixed()`)
- Linha 135: `{String(memoryBraille)}` - memoryBraille é string

**Padrão:**
```tsx
const cpuBar = createBar(systemResources.cpuUsage, 100, 20); // Retorna string
const memPercent = isNaN(...) ? '0.0%' : `${...toFixed(1)}%`; // String template
...
<Text color={theme.colors.info}>{String(cpuBar)}</Text>  // ❌ String() desnecessário
<Text color={theme.colors.primary}>{String(memPercent)}</Text>  // ❌ String() desnecessário
```

### 2. **ModuleDetailsPane.tsx** (CRÍTICO - 2 ocorrências)
Caminho: `src/cli/components/opentui/dashboard/ModuleDetailsPane.tsx`

**Linhas problemáticas:**
- Linha 49: `{String(module.pid)}` - pid é number, String() é necessário mas tipo pode estar errado
- Linhas 57, 62: `{createBar(...)}` - createBar retorna string
- Linha 63: `{formatMemory(...)}` - formatMemory retorna string

**Padrão:**
```tsx
<Text>
  CPU: {createBar(module.cpu ?? 0, 100, 15)} {(module.cpu ?? 0).toFixed(1)}%
</Text>
// createBar retorna: "██████░░░░░░░░░░░░░"
// .toFixed(1) retorna: "45.2"
// Ambos são strings que estão sendo passadas direto
```

### 3. **ModuleDetailsScreen.tsx** (CRÍTICO - 2 ocorrências)
Caminho: `src/cli/components/opentui/dashboard/ModuleDetailsScreen.tsx`

**Linhas problemáticas:**
- Linha 146: `{String(module.pid)}` - String() em number
- Linha 158: `{module.cpu.toFixed(1)}%` - toFixed retorna string

**Padrão:**
```tsx
<Text>
  <Text bold>CPU:</Text> {module.cpu.toFixed(1)}%
</Text>
// .toFixed(1) retorna string primitiva "45.2"
```

### 4. **ModuleRow.tsx** (1 ocorrência)
Caminho: `src/cli/components/opentui/dashboard/ModuleRow.tsx`

**Linha problemática:**
- Linha 125: `{String(autoRestartInfo.secondsRemaining)}s`

**Padrão:**
```tsx
<Text color="cyan"> 🔄{String(autoRestartInfo.secondsRemaining)}s</Text>
// autoRestartInfo.secondsRemaining é number
```

### 5. **EnvScreen.tsx** (1 ocorrência)
Caminho: `src/cli/components/opentui/dashboard/EnvScreen.tsx`

**Linha problemática:**
- Linha 198: `{String(file.size)} bytes`

### 6. **CommanderScreen.tsx** (1 ocorrência)
Caminho: `src/cli/components/opentui/dashboard/CommanderScreen.tsx`

**Linha problemática:**
- Linha 293: `{String(scrollOffset)}`

### 7. **LogViewer.tsx** (1 ocorrência)
Caminho: `src/cli/components/opentui/LogViewer.tsx`

**Linha problemática:**
- Linha 201: `{copyCount}_` - copyCount é number, misturado com underscore string

---

## Análise Detalhada do Erro

### Onde o erro ocorre?

O erro vem do arquivo compilado:
```
C:\Users\ThiagoSantos\Documents\github\canto\node_modules\@opentui\react\chunk-9gg102mq.js:444:15
```

Este é um arquivo bundled da OpenTUI que valida o tipo de children. A linha 444 está verificando se o tipo de `children` é válido.

### Por que ocorre?

A OpenTUI define o tipo de `children` assim:

```typescript
// src/types/opentui-jsx.d.ts (seu tipo local)
interface BaseProps {
  children?: React.ReactNode;
}

interface TextProps extends BaseProps {
  // ... outras props
}
```

`React.ReactNode` permite:
- string
- number
- boolean
- React.ReactElement
- React.ReactFragment
- React.ReactPortal
- null
- undefined

**MAS:** A implementação interna da OpenTUI pode estar mais restritiva e aceita apenas:
- string primitiva
- React elements

### Problema específico:

Quando você faz:
```tsx
<Text>{String(cpuBar)}</Text>
```

Você está criando uma situação onde:
1. `cpuBar` é uma string (resultado de `createBar()`)
2. `String(cpuBar)` também é uma string
3. React renderiza isso como um nó válido
4. MAS a OpenTUI pode estar fazendo validação adicional que falha com certos tipos

---

## Recomendações de Correção

### Solução Padrão: Remover `String()` Desnecessário

**Antes (❌):**
```tsx
const cpuBar = createBar(systemResources.cpuUsage, 100, 20);
<Text>{String(cpuBar)}</Text>
```

**Depois (✓):**
```tsx
const cpuBar = createBar(systemResources.cpuUsage, 100, 20);
<Text>{cpuBar}</Text>
```

### Padrão para Números: Converter Antes de Renderizar

**Antes (❌):**
```tsx
<Text>{String(module.pid)}</Text>
<Text>{module.cpu.toFixed(1)}%</Text>
<Text>{String(autoRestartInfo.secondsRemaining)}s</Text>
```

**Depois (✓):**
```tsx
<Text>{`${module.pid}`}</Text>  {/* Template literal */}
<Text>{`${module.cpu.toFixed(1)}%`}</Text>  {/* Template literal para resultado de toFixed */}
<Text>{`🔄${autoRestartInfo.secondsRemaining}s`}</Text>  {/* Combina tudo em template literal */}
```

### Padrão para Múltiplos Valores em Linha: Use Templates

**Antes (❌):**
```tsx
<Text>
  CPU: {createBar(module.cpu ?? 0, 100, 15)} {(module.cpu ?? 0).toFixed(1)}%
</Text>
```

**Depois (✓):**
```tsx
<Text>
  {`CPU: ${createBar(module.cpu ?? 0, 100, 15)} ${(module.cpu ?? 0).toFixed(1)}%`}
</Text>
```

### Padrão Avançado: Separar em Componentes Se Necessário

Se a mistura de tipos é muito complexa, separe em subcomponentes:

```tsx
<Box flexDirection="row">
  <Text>{`CPU: `}</Text>
  <Text>{cpuBar}</Text>
  <Text>{`${cpuValue.toFixed(1)}%`}</Text>
</Box>
```

---

## Checklist de Correção

- [ ] **ModernHeader.tsx** - Remover 5x `String()` desnecessários (linhas 102, 106, 125, 129, 135)
- [ ] **ModuleDetailsPane.tsx** - Converter `createBar()` em template literal (linhas 57, 62) e `toFixed()` (linha 63)
- [ ] **ModuleDetailsScreen.tsx** - Converter `.toFixed()` em template literal (linha 158) e `String()` desnecessário (linha 146)
- [ ] **ModuleRow.tsx** - Converter `String()` em template literal (linha 125)
- [ ] **EnvScreen.tsx** - Converter `String()` em template literal (linha 198)
- [ ] **CommanderScreen.tsx** - Converter `String()` em template literal (linha 293)
- [ ] **LogViewer.tsx** - Adicionar String() ou template literal (linha 201)

---

## Resumo dos Padrões de Erro

| Tipo | Exemplo | Fix |
|------|---------|-----|
| String() desnecessário | `{String(stringValue)}` | `{stringValue}` |
| .toFixed() em Text | `{value.toFixed(1)}` | `` {`${value.toFixed(1)}`} `` |
| createBar() em Text | `{createBar(...)}` | `` {`${createBar(...)}`} `` |
| Número sem conversão | `{number}` | `` {`${number}`} `` |
| Combinado | `{value} {other.toFixed(1)}%` | `` {`${value} ${other.toFixed(1)}%`} `` |

---

## Teste de Validação

Após as correções, procure por estes padrões no código:

```bash
# Buscar String() dentro de <Text>
grep -rn "<Text.*String(" src/cli/components/opentui

# Buscar .toFixed diretamente em <Text>
grep -rn "<Text.*\.toFixed" src/cli/components/opentui

# Buscar createBar/formatMemory/formatCPU em <Text>
grep -rn "<Text.*createBar\|<Text.*formatCPU\|<Text.*formatMemory" src/cli/components/opentu
