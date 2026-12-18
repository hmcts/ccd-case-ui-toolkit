import { createRequire } from 'node:module';
import { join, relative } from 'node:path';
import { realpathSync, writeFileSync } from 'node:fs';

// This is a scoped contract check; unrelated strict declaration diagnostics remain visible.
export function checkPackedFlagContract(consumerDirectory, evidence) {
  const consumer = realpathSync(consumerDirectory);
  const ts = createRequire(join(consumer, 'package.json'))('typescript');
  const fixture = join(consumer, 'flag-pipe-contract.ts');
  writeFileSync(fixture, `import { AsyncPipe } from '@angular/common';
import { FlagFieldDisplayPipe, type CaseEditSubmitForm } from '@hmcts/ccd-case-ui-toolkit';
import { Observable, Subscribable } from 'rxjs';
type IsAny<T> = 0 extends (1 & T) ? true : false;
const validAsyncPipe: IsAny<AsyncPipe> = false;
const validTransform: IsAny<AsyncPipe['transform']> = false;
const validObservable: IsAny<Observable<string>> = false;
const validSubscribable: IsAny<Subscribable<string>> = false;
void validAsyncPipe; void validTransform; void validObservable; void validSubscribable;
declare const flag: FlagFieldDisplayPipe;
const inherited: AsyncPipe = flag;
declare const value: PromiseLike<string>;
declare const observable: Observable<string>;
const promiseResult = flag.transform(value);
const observableResult = flag.transform(observable);
const nullResult = flag.transform(null);
type IsEqual<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
const promiseType: IsEqual<typeof promiseResult, string | null> = true;
const observableType: IsEqual<typeof observableResult, string | null> = true;
const nullType: IsEqual<typeof nullResult, null> = true;
const promiseNotAny: IsAny<typeof promiseResult> = false;
const observableNotAny: IsAny<typeof observableResult> = false;
const nullNotAny: IsAny<typeof nullResult> = false;
void inherited; void promiseType; void observableType; void nullType;
void promiseNotAny; void observableNotAny; void nullNotAny;
type SubmitResult = ReturnType<CaseEditSubmitForm['submit']>;
const submitType: IsEqual<SubmitResult, Observable<object>> = true;
const submitNotAny: IsAny<SubmitResult> = false;
void submitType; void submitNotAny;
`);
  const options = {
    strict: true, skipLibCheck: false, noEmit: true,
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, types: []
  };
  const program = ts.createProgram([fixture], options);
  // Angular 17-21 emitted root index.d.ts; Angular 22+ emits types/<pkg>.d.ts.
  const packageSource = program.getSourceFiles().find((source) =>
    /[/\\]@hmcts[/\\]ccd-case-ui-toolkit[/\\](?:index\.d\.ts|types[/\\]hmcts-ccd-case-ui-toolkit\.d\.ts)$/.test(source.fileName));
  const flag = packageSource?.statements.find((statement) =>
    ts.isClassDeclaration(statement) && statement.name?.text === 'FlagFieldDisplayPipe');
  if (!flag) throw new Error('Packed FlagFieldDisplayPipe declaration was not found');
  const imports = packageSource.statements.filter((statement) => {
    if (!ts.isImportDeclaration(statement) || !statement.importClause?.namedBindings ||
      !ts.isNamedImports(statement.importClause.namedBindings)) return false;
    return statement.importClause.namedBindings.elements.some((element) =>
      ['AsyncPipe', 'Observable', 'Subscribable'].includes((element.propertyName ?? element.name).text));
  });
  const caseEdit = packageSource.statements.find((statement) =>
    ts.isInterfaceDeclaration(statement) && statement.name.text === 'CaseEditModel');
  const submit = caseEdit?.members.find((member) => ts.isMethodSignature(member) && member.name.getText(packageSource) === 'submit');
  if (!submit) throw new Error('Packed case-edit submit declaration was not found');
  const submitTypeName = submit.type && ts.isTypeReferenceNode(submit.type) ? submit.type.typeName.getText(packageSource) : '';
  const usesCompat = packageSource.statements.some((statement) =>
    ts.isImportDeclaration(statement) && statement.moduleSpecifier.text === 'rxjs-compat' &&
    statement.importClause?.namedBindings && ts.isNamedImports(statement.importClause.namedBindings) &&
    statement.importClause.namedBindings.elements.some((element) => element.name.text === submitTypeName));
  const diagnostics = ts.getPreEmitDiagnostics(program);
  const targeted = diagnostics.filter((diagnostic) => !diagnostic.file || (
    diagnostic.file.fileName === fixture ||
    (usesCompat && /[/\\]rxjs-compat[/\\]/.test(diagnostic.file.fileName)) ||
    (diagnostic.file === packageSource && [flag, ...imports].some((node) => diagnostic.start >= node.getStart() && diagnostic.start < node.getEnd()))
  ));
  const unrelated = diagnostics.filter((diagnostic) => !targeted.includes(diagnostic));
  const diagnosticHost = {
    getCurrentDirectory: () => consumer, getCanonicalFileName: (file) => file, getNewLine: () => '\n'
  };
  if (unrelated.length) {
    writeFileSync(join(evidence, 'declaration-diagnostics.txt'), ts.formatDiagnostics(unrelated, diagnosticHost));
    const counts = new Map();
    for (const diagnostic of unrelated) {
      const file = relative(consumer, diagnostic.file.fileName);
      counts.set(file, (counts.get(file) ?? 0) + 1);
    }
    const summary = [...counts].map(([file, count]) => `  ${file} (${count})`).join('\n');
    process.stderr.write(`Strict declaration diagnostics outside the packed contracts (${unrelated.length}):\n${summary}\n`);
  }
  if (usesCompat) throw new Error('Packed case-edit submit must use the rxjs Observable type, not rxjs-compat');
  if (targeted.length) throw new Error(`Packed flag and case-edit contracts failed:\n${ts.formatDiagnosticsWithColorAndContext(targeted, diagnosticHost)}`);
  process.stdout.write('Packed flag and case-edit contracts passed; unrelated strict diagnostics are reported separately.\n');
}
