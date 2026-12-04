/** ClaicyScript interpreter v1.1 */
import { CSPropertyNameType, CSObjectPropertys, ClaicyScript, CSFunctionCallback, CSObject, CSBaseAllValues, CSInterface, CSString, CSFunctionCallbackParams, CSNumber, CSFunction } from "./typesDefinitions/buildings"
export { CSPropertyNameType, CSObjectPropertys, ClaicyScript, CSFunctionCallback };
/** a member node, a access to node */
type MemberNode = {
    type: "Member";
    object: any;
    property: string;
};
export class ReturnException {
    value: ClaicyScript.BaseAllValues;
    constructor(value: ClaicyScript.BaseAllValues) {
        this.value = value;
    }
}
export namespace CSKeyreprScheme {
    export var inWeb = typeof window !== 'undefined';
    export var keywordsColor = (!inWeb) ? '\x1b[38;5;175m' : '';
    export var identifiers = (!inWeb) ? '\x1b[38;5;140m' : '';
    export var strings = (!inWeb) ? '\x1b[38;5;77m' : '';
    export var propertys = (!inWeb) ? '\x1b[38;5;221m' : '';
    export var zeroReset = (!inWeb) ? '\x1b[0m' : '';
}
/** the typer checker */
export namespace CSTypeChecker {
    /** returns true if is a list */
    export function isCSArray(value: ClaicyScript.BaseAllValues): value is ClaicyScript.Array {
        return typeof value === "object" && value !== null && value.type === "array";
    }
    /** returns true if is a object */
    export function isCSObject(value: ClaicyScript.BaseAllValues): value is ClaicyScript.Object {
        return typeof value === "object" &&
            value !== null &&
            "type" in value &&
            value.type === "obj" &&
            "object" in value;
    }
    /** returns true if is a interface */
    export function isCSInterface(value: ClaicyScript.BaseAllValues): value is ClaicyScript.Interface {
        return typeof value === "object" &&
            value !== null &&
            "type" in value &&
            value.type === "interface" &&
            "props" in value && typeof value.props === 'object';
    }
    /** returns true if is a function */
    export function isCSFunction(value: ClaicyScript.BaseAllValues): value is ClaicyScript.Function {
        return typeof value === "object" &&
            value !== null &&
            "type" in value &&
            value.type === "func" &&
            "func" in value;
    }
    /** returns true if is a user function */
    export function isCSUserFunction(value: ClaicyScript.BaseAllValues): value is ClaicyScript.UserFunction {
        return typeof value === "object" &&
            value !== null &&
            "type" in value &&
            value.type === "userFunc" &&
            "params" in value &&
            "body" in value;
    }
    export function isFunctorizable(value: ClaicyScript.BaseAllValues): value is (ClaicyScript.UserFunction | ClaicyScript.Function) {
        return isCSUserFunction(value) || isCSFunction(value);
    }
    export function isCSAny(value: any): value is ClaicyScript.BaseAllValues {
        return (
            typeof value === 'string' ||
            typeof value === 'number' ||
            typeof value === 'boolean' ||
            (isCSFunction(value) || isCSUserFunction(value)) ||
            isCSObject(value) ||
            isCSArray(value) ||
            isCSInterface(value)
        )
    }
}
/** the api */
export namespace CSApi {
    export type CSApiTypes = 'interface' | 'function' | 'object';
    export function newObject(o?: ClaicyScript.Object | undefined) {
        let object: ClaicyScript.Object = o ?? { type: 'obj', object: {} };
        // package
        object.object.set = {
            type: 'func', func: (params: ClaicyScript.CallbackParams) => {
                // packageSet
                if (typeof params[0] !== 'string') throw new Error("Not allowed");
                object.object[params[0]] = params[1];
                return true as ClaicyScript.Bool;
            }
        };
        // package
        object.object.get = {
            type: 'func', func: (params: ClaicyScript.CallbackParams) => {
                // packageGet
                if (typeof params[0] !== 'string') throw new Error("Not allowed");
                return object.object[params[0]] as ClaicyScript.BaseAllValues;
            }
        };
        // package
        object.object.has = {
            type: 'func', func: (params: ClaicyScript.CallbackParams) => {
                // packageGet
                if (typeof params[0] !== 'string') throw new Error("Not allowed");
                return params[0] in object.object as ClaicyScript.Bool;
            }
        };
        return object as ClaicyScript.Object;
        }
    export function PrototypersCreator(from?: {
        based: CSBaseAllValues
        functor: CSBaseAllValues
    } | undefined, globalSymbols: CSObjectPropertys = {}) {
        let ob = new CSApi.ClaicyObject();
        let proto = newObject();
        ob.append('prototype', proto);
        if (from) {
            let [basedClass, functor] = [from?.based ?? null, from?.functor ?? null];
            if (CSTypeChecker.isCSObject(basedClass) && CSTypeChecker.isFunctorizable(functor)) {
                proto.object._functor_ = new CSApi.ClaicyFunctor(async (f, thisParam, ...ps) => {
                    let prot = basedClass.object.prototype as ClaicyScript.Object;
                    let fnRun = (await run([], {}, true)).callFunc;
                    for (const [k, v] of Object.entries(prot.object)) {
                        (thisParam as ClaicyScript.Object).object[k] = v;
                    }
                    newObject(thisParam as CSObject);

                    let functorRepr = prot.object._functor_;
                    let scopea = {...f, super: functorRepr};
                    let ar = [thisParam, ...ps];

                    await fnRun(functor, ar, {...scopea, ...globalSymbols});
                    return true;
                }, proto).build();
            }
        }
        ob.append('_functor_', new CSApi.ClaicyFunctor(async(f, ...ps) => {
            let x: CSObject = {type: 'obj', object: {}};
            let ab = (f.privateThis as CSObject).object.prototype as CSObject;
            let functorRepr = ab.object._functor_;
            let fnRun = (await run([], {}, true)).callFunc;
            for (const [k, v] of Object.entries(ab.object)) {
                x.object[k] = v;
            }
            newObject(x);
            let args = [x, ...ps.slice(1)];
            await fnRun(functorRepr, args, {...(f ?? {}), ...globalSymbols});
            return x;
        }));
        return ob.build()
    }
    export interface ClaicyThing {
        build(): CSBaseAllValues;
    }
    export interface CSFunctionContext extends CSObjectPropertys {
        ['privateThis']: CSObject | 0;
    }
    export function isInstance(target: CSBaseAllValues, source: CSBaseAllValues) {
        if (CSTypeChecker.isCSInterface(source)) {
            if ('@imagic' in source.props) {
                let magicer = source.props['@imagic'];
                if (magicer == 'IFunctionValider') {
                    return CSTypeChecker.isCSFunction(target) || CSTypeChecker.isCSUserFunction(target);
                }
            }
        }
        if (!CSTypeChecker.isCSObject(target)) return false;

        // interfaces
        if (Array.isArray(target.interfaces)) {
            for (let iface of target.interfaces) {
                for (let prop in iface.props) {
                    if (!(prop in target.object)) {
                        return false;
                    }

                    let expectedType = iface.props[prop];
                    let value = target.object[prop];

                    if (expectedType.startsWith('IFunctor(')) {
                        if (!(CSTypeChecker.isCSFunction(value) || CSTypeChecker.isCSUserFunction(value)))
                            return false;
                    }

                    if (expectedType === "number" && typeof value !== "number") {
                        return false
                    }

                    if (expectedType === "string" && typeof value !== "string") {
                        return false;
                    }
                }
                if (CSTypeChecker.isCSInterface(iface) && CSTypeChecker.isCSInterface(source) && (iface.name === source.name)) return true;
            }
        }

        return false;
    }
    export function isAClaicyDynamic(x: any): x is ClaicyThing {
        return typeof x === 'object' && 'build' in x && typeof x.build == 'function';
    }
    export class ClaicyObject implements ClaicyThing {
        public props: [string, (ClaicyThing | any)][];
        public traits?: CSInterface[] | undefined;
        constructor(obj: CSBaseAllValues = 0) {
            this.props = [];
            if (CSTypeChecker.isCSObject(obj)) {
                this.traits = obj.interfaces
                for (const [k, v] of Object.entries(obj.object)) {
                    this.append(k, v);
                }
            }
        }
        append(name: string, val: ClaicyThing | any) {
            this.props.push([String(name), val]);
        }
        build(): CSObject {
            let o: CSObject = { type: 'obj', object: {}, interfaces: this.traits };
            for (const [k, v] of this.props) {
                if (v instanceof ClaicyFunctor) {
                    v.privateThis = o;
                }
                let kv = isAClaicyDynamic(v) ? v.build() : v;
                if (CSTypeChecker.isCSAny(kv))
                    o.object[k] = kv;
            }
            return o;
        }
    }
    export class ClaicyFunctorProto implements ClaicyThing {
        public params: [string, string][];
        public retval: string;
        constructor(params: typeof this.params, retval='any') {
            this.params = params;
            this.retval = retval;
        }
        build(): CSString {
            return 'IFunctor(' + this.params.map(v => `${v[0]}:\x1b[38;5;194m${v[1]}\x1b[0m`).join(', ') + `): \x1b[38;5;194m${this.retval}\x1b[0m`;
        }
    }
    export class ClaicyInterface implements ClaicyThing {
        public name?: string;
        public props: [string, ClaicyFunctorProto | string][];
        constructor(name?: string | ClaicyInterface) {
            if (name instanceof ClaicyInterface) {
                this.props = [...name.props];
            }
            else {
                this.props = [];
                this.name = name;
            }
        }
        addTraitExpectative(name: string, prop: ClaicyFunctorProto | string) {
            this.props.push([name, prop]);
        }
        build(): CSInterface {
            let i: CSInterface = { name: this.name, props: {}, type: 'interface'};
            for (const [propName, typeName] of this.props) {
                const typeResolve = typeName instanceof ClaicyFunctorProto ? typeName.build() : typeName;
                i.props[propName] = typeResolve;
            }
            return i;
        }
    }
    export class ClaicyFunctor implements ClaicyThing {
        public func: (f: CSFunctionContext, ...p: CSBaseAllValues[]) => CSBaseAllValues | Promise<CSBaseAllValues>;
        public privateThis?: CSObject;
        constructor(func: typeof this.func, tha: typeof this.privateThis = undefined) {
            if (typeof func !== 'function')
                throw new Error('must be func');
            if (tha) {
                this.privateThis = tha;
            }
            this.func = func;
        }
        build(): CSFunction {
            return {
                type: 'func',
                func: async (params: CSFunctionCallbackParams, scope?: CSObjectPropertys) => { 
                    let value = await this.func({...(scope ?? {}), privateThis: this.privateThis ?? 0}, ...params);
                    if (!CSTypeChecker.isCSAny(value))
                        throw new Error('not a valid value');
                    return CSTypeChecker.isCSAny(value) ? value : 0;
                }
            }
        }
    }
}
export function interfaceError(name: CSPropertyNameType, msg: string) {
    return `at ${CSKeyreprScheme.keywordsColor}interface${CSKeyreprScheme.zeroReset} ${CSKeyreprScheme.identifiers}${name}${CSKeyreprScheme.zeroReset}: ${msg}`
}
export function interfaceRep(name: CSPropertyNameType, msg:string = "") {
    return `${CSKeyreprScheme.keywordsColor}interface${CSKeyreprScheme.zeroReset} ${CSKeyreprScheme.identifiers}${name}${CSKeyreprScheme.zeroReset}${msg}`;
}
export function createEnum(name: CSPropertyNameType, allowedValues: ClaicyScript.BaseAllValues[]): ClaicyScript.Function {
    return {
        type: 'func',
        func: (params) => {
            const value = params[0];

            if (!allowedValues.includes(value)) {
                throw new TypeError(
                    `at ${CSKeyreprScheme.keywordsColor}interface${CSKeyreprScheme.zeroReset} ${CSKeyreprScheme.identifiers}${name}${CSKeyreprScheme.zeroReset} ${CSKeyreprScheme.keywordsColor}extends${CSKeyreprScheme.zeroReset} ${CSKeyreprScheme.identifiers}InternalDocsStrictEnum${CSKeyreprScheme.zeroReset}: '${value}' is not valid in this ${CSKeyreprScheme.identifiers}InternalDocsStrictEnum${CSKeyreprScheme.zeroReset}`
                );
            }

            return value;
        }
    };
}
export function errorAtCls(name: CSPropertyNameType, msg: ClaicyScript.String, before = "") {
    return `at ${CSKeyreprScheme.keywordsColor}class${CSKeyreprScheme.zeroReset} ${CSKeyreprScheme.identifiers}${name}${CSKeyreprScheme.zeroReset}: (${before}${msg})`
}
export function tokenize(code: string) {
    const tokens = [];
    let i = 0;

    const isLetter = (c: string) => /[a-zA-Z_]/.test(c);
    const isNumber = (c: string) => /[0-9]/.test(c);

    while (i < code.length) {
        let c = code[i];

        if (/\s/.test(c)) {
            i++;
            continue;
        }

        if (c === "/" && code[i + 1] === "/") {
            while (i < code.length && code[i] !== "\n") {
                i++;
            }
            continue;
        }

        if (c === '"' || c === "'") {
            let quoteType = c;
            let value = "";
            i++;
            while (i < code.length && code[i] !== quoteType) {
                value += code[i++];
            }
            i++;
            tokens.push({ type: "string", value });
            continue;
        }

        if (isLetter(c)) {
            let value = "";
            while (i < code.length && (isLetter(code[i]) || isNumber(code[i]))) {
                value += code[i++];
            }
            tokens.push({ type: "identifier", value });
            continue;
        }

        if (isNumber(c)) {
            let value = "";
            while (i < code.length && isNumber(code[i])) {
                value += code[i++];
            }
            tokens.push({ type: "number", value: Number(value) });
            continue;
        }

        tokens.push({ type: "symbol", value: c });
        i++;
    }

    return tokens;
}
export function parse(tokens: ({ type: string; value: string; } | { type: string; value: number; })[]) {
    let i = 0;

    function peek(): any {
        return tokens[i];
    }

    function consume(): any {
        return tokens[i++];
    }

    function parseReturn() {
        consume(); // return

        let value = null;

        if (peek()?.value !== ";") {
            value = parseExpression();
        }

        expect(";");

        return {
            type: "Return",
            value
        };
    }

    function expect(value: string) {
        let t = consume();
        if (!t || t.value !== value) {
            throw new Error("Expected " + value);
        }
    }
    function parseFunction(ignoreStartName: string | null = null, defaultPs?: string[] | undefined): ({
        type: string,
        name: string,
        params: any[],
        body: any[]
    }) {
        if (ignoreStartName === null) {
            consume(); // function
        }
        let name = ignoreStartName !== null ? ignoreStartName : consume().value;

        expect("(");

        let params = [...(defaultPs ?? [])];

        while (peek() && peek().value !== ")") {
            params.push(consume().value);
            if (peek()?.value === ",") consume();
        }

        expect(")");
        expect("{");

        let body = [];

        while (peek() && peek().value !== "}") {
            let stmt = parseStatement();
            if (stmt) body.push(stmt);
        }

        expect("}");

        return {
            type: "FunctionDecl",
            name,
            params,
            body
        };
    }
    function parseClsFunction(): ({
        type: string,
        name: string,
        params: any[],
        body: any[],
        expectatives: any[]
    }) {
        consume(); // function

        let expectatives:any[] = [];
        let name = consume().value;

        expect("(");

        let params = [];

        while (peek() && peek().value !== ")") {
            params.push(consume().value);
            if (peek()?.value === ",") consume();
        }

        expect(")");

        if (peek() && peek().value === 'extends') {
            consume();
            // its going to extend varius
            if (peek() && peek().value === "(") {
                consume();
                while (peek() && peek().value !== ")") {
                    expectatives.push(consume().value);
                    if (peek()?.value === ",") consume();
                } 
                consume();
            }
            // single interface
            else {
                expectatives.push(consume().value)
            }
        }

        expect("{");

        let body = [];

        while (peek() && peek().value !== "}") {
            let stmt = parseStatement();
            if (stmt) body.push(stmt);
        }

        expect("}");

        return {
            type: "FunctionDecl",
            name,
            params,
            body,
            expectatives
        };
    }
    function parseExpression() {
        let left = parsePrimary();

        while (peek() && ["==", ">", "<"].includes(peek().value)) {
            let op = consume().value;
            let right = parsePrimary();

            left = {
                type: "BinaryOp",
                operator: op,
                left,
                right
            };
        }

        return left;
    }
    function parseIf(): any {
        consume();

        expect("(");
        let condition = parseExpression();
        expect(")");

        expect("{");

        let body = [];

        while (peek() && peek().value !== "}") {
            body.push(parseStatement());
        }

        expect("}");

        let elseBody = null;

        if (peek()?.value === "else") {
            consume();
            expect("{");

            elseBody = [];

            while (peek() && peek().value !== "}") {
                elseBody.push(parseStatement());
            }

            expect("}");
        }

        return {
            type: "If",
            condition,
            body,
            elseBody
        };
    }
    function parseClassi(): any {
        consume();
        let aceptableKeys = ['extends', 'implements'];
        let name = !aceptableKeys.includes(peek().value) && peek().value !== '{' ? consume().value : 'anonymusCls';
        let extend = null;
        let implementse = [];

        while (peek() && peek().value !== '{') {
            let i = consume().value;
            if (!aceptableKeys.includes(i)) {
                throw new Error ('unexpected ' + String(i));
            }
            if (i === 'extends') {
                extend = parsePrimary();
            }
            else if (i === 'implements') {
                implementse.push(parsePrimary());
            }
        }

        expect('{');

        let startInfo = {
            type: 'classiDef',
            classiName: name,
            extend,
            implTraits: implementse,
            methods: [] as ReturnType<typeof parseFunction>[]
        }
        /*classi Micls {
            method(a) {
                this.set('algo', a);
            }
            method miMetodo() {
                print(this.algo);
            }
        }*/
        while (peek() && peek().value !== '}') {
            let iden = String(consume().value);
            if (iden === 'method') {
                let name = peek().value !== '(' ? consume().value : '_functor_';
                startInfo.methods.push(parseFunction(name, ['this']));    
            }
        }
        expect('}');
        return startInfo;
    }
    function parsePrimary(): any {
        let token = consume();

        let node;

        if (token.type === "number") {
            node = { type: "Number", value: token.value };
        }

        if (token.type === 'identifier' && token.value === 'classi') {
            return parseClassi();
        }

        if (token.type === "identifier" && token.value === "func") {
            expect("(");

            let params = [];

            while (peek() && peek().value !== ")") {
                params.push(consume().value);
                if (peek()?.value === ",") consume();
            }

            expect(")");
            expect("{");

            let body = [];

            while (peek() && peek().value !== "}") {
                let stmt = parseStatement();
                if (stmt) body.push(stmt);
            }

            expect("}");

            return {
                type: "AnonymousFunction",
                params,
                body
            };
        }

        if (token.type === "identifier") {
            node = { type: "Identifier", name: token.value };
        }

        if (token.type === "string") {
            node = { type: "String", value: token.value };
        }

        let parent;

        while (peek() && peek().value === ".") {
            consume();
            let prop = consume();

            node = {
                type: "Member",
                object: node,
                property: prop.value
            };
            parent = node.object;
        }

        let acessTo = null;
        if (peek() && peek().value === ':') {
            consume();
            acessTo = consume().value;

            if (!parent) parent = node;
            
            node = {
                type: "Member",
                object: node,
                property: acessTo
            };
        }

        // call
        if (peek()?.value === "(") {
            consume();

            let args = [];

            while (peek() && peek().value !== ")") {
                args.push(parseExpression());
                if (peek()?.value === ",") consume();
            }

            expect(")");

            return {
                type: acessTo !== null ? "CallMethod" : "Call",
                parent,
                acessTo,
                callee: node,
                args
            };
        }

        return node;
    }

    function parseVar() {
        consume(); // var

        let name = consume().value;

        expect("=");

        let value = parseExpression();

        expect(";");

        return {
            type: "VarDecl",
            name,
            value
        };
    }

    function parseClass() {
        consume();
        let name = consume().value;

        expect("{");

        let body = [];

        while (peek() && peek().value !== "}") {
            body.push(parseStatement());
        }

        expect("}");

        return {
            type: "Class",
            name,
            body
        };
    }

    function parseFor() {
        consume();
        let variable = consume().value;

        expect("in");

        let inWhat = parseExpression();

        expect("{")

        let body = [];

        while (peek() && peek().value !== "}") {
            body.push(parseStatement());
        }

        expect("}");

        return {
            type: "For",
            variable,
            inWhat,
            body
        };
    }

    function parseInterface() {
        consume(); // interface
        let name = consume().value;
        let expectatives: ClaicyScript.String[] = [] as ClaicyScript.String[];

        if (peek() && peek().value === 'extends') {
            consume();
            // its going to extend varius
            if (peek() && peek().value === "(") {
                consume();
                while (peek() && peek().value !== ")") {
                    expectatives.push(consume().value);
                    if (peek()?.value === ",") consume();
                }
                consume();
            }
            // single interface
            else {
                expectatives.push(consume().value)
            }
        }

        expect("{");

        let props: Record<string, string> = {};

        while (peek() && peek().value !== "}") {
            let propName;
            let typeName;
            if (peek().value === 'var') {
                expect("var");
                propName = consume().value;
                expect(":");
                typeName = consume().value;
                if (typeof typeName === 'string') typeName = (typeName == 'String' || typeName == 'Number' || typeName == 'Boolean') ? typeName.toLowerCase() : typeName
                expect(";");
            }
            else if (peek().value === 'func') {
                expect('func');
                let paramTypes = [];
                if (peek().value == '(') propName = '_functor_';
                else propName = consume().value;
                expect('(');
                while (peek() && peek().value !== ')') {
                    if (peek().type == 'identifier') {
                        var namea = consume().value;
                        if (peek().value == ':') {
                            expect(':');
                            paramTypes.push(namea + ':' + `${CSKeyreprScheme.identifiers}` + consume().value + `${CSKeyreprScheme.zeroReset}`);
                        } else paramTypes.push(namea + ':' + 'any');
                        if (peek().value !== ')') 
                            expect(',');
                    }
                }
                consume();
                var typeret = 'any'
                if (peek().value == ':') {
                    expect(':');
                    typeret = consume().value;
                }
                expect(';');
                typeName = 'IFunctor' + `(${paramTypes.join(',')}): ${CSKeyreprScheme.identifiers}${typeret}${CSKeyreprScheme.zeroReset}`;
            }

            props[propName] = typeName;
        }

        expect("}");

        return {
            type: "Interface",
            name,
            props,
            expectatives
        };
    }

    function parseStatement(): any {
        let t = peek();

        if (t.value === "interface") return parseInterface();
        if (t.value === "var") return parseVar();
        if (t.value === "return") return parseReturn();
        if (t.value === "func") return parseFunction();
        if (t.value === "classi") return parseClassi();

        if (t.value === "classfunc") return parseClsFunction();
        if (t.value === "for") return parseFor();
        if (t.value === "if") return parseIf();
        if (t.type === "identifier") {
            let expr = parseExpression();
            expect(";");

            return {
                type: "ExprStmt",
                expr
            };
        }

        consume();
    }

    let ast = [];

    while (i < tokens.length) {
        let t = peek();

        if (t.value === "class") {
            ast.push(parseClass());
        } else {
            ast.push(parseStatement());
        }
    }

    return ast;
}
export async function run(ast: any, globalSymbolsP: any, makeOne: true): Promise<({ evalExpr: Function, recursiveInterprete: Function , callFunc: (callee: ClaicyScript.BaseAllValues, argsa: ClaicyScript.CallbackParams, scop: CSObjectPropertys) => Promise<ClaicyScript.BaseAllValues>})>;
export async function run(ast: any[], globalSymbolsP: CSObjectPropertys, makeOne?: false): Promise<CSObjectPropertys>;
export async function run(ast: any[], globalSymbolsP: CSObjectPropertys, makeOne: boolean = false): Promise<CSObjectPropertys | ({ evalExpr: Function, recursiveInterprete: Function , callFunc: (callee: ClaicyScript.BaseAllValues, argsa: ClaicyScript.CallbackParams, scop: CSObjectPropertys) => Promise<ClaicyScript.BaseAllValues>})> {
    let scopea = {};
    let globalSymbols = globalSymbolsP;

    async function callFunc(callee: ClaicyScript.BaseAllValues, argsa: ClaicyScript.CallbackParams, currentScope: CSObjectPropertys) {

        let args = [];

        for (let arg of argsa) {
            args.push(arg);
        }

        if (!(typeof callee === 'object' && 'type' in callee)) throw new Error("no callable function");
        
        let localScope: Record<string, ClaicyScript.BaseAllValues> = {};

        // asignar local scope
        for (let [k, v] of Object.entries(currentScope)) {
            localScope[k] = v;
        }

        if (callee.type === 'userFunc') {
            if (!('params' in callee && Array.isArray(callee.params))) throw new Error("no callable function");

            // asignar parámetros
            for (let i = 0; i < callee.params.length; i++) {
                localScope[callee.params[i]] = args[i];
            }

            localScope.arguments = { type: 'obj', object: {
                __claicySmarty: {type:'obj', object: {
                    iterator: {type:'func', func: (params) => args[Number(params[1])]},
                    length: {type:'func', func: (params) => args.length},
                }},
                '_functor_': {type: 'func', func: (params) => args[Number(params[0])]}
            }}

            // ejecutar cuerpo
            let vale;
            try { vale = await recursiveInterprete(callee.body, localScope); }
            catch (ex) {
                if (ex instanceof ReturnException) {
                    let result = ex.value;

                    if ('expectatives' in callee && Array.isArray(callee.expectatives) && callee.expectatives.length > 0) {
                        if (CSTypeChecker.isCSObject(result)) {
                            result.classesHeredated = [];
                            result.interfaces = [];
                        }

                        for (let ifaceName of callee.expectatives) {
                            let iface = globalSymbols[ifaceName] || localScope[ifaceName];

                            if (CSTypeChecker.isCSObject(result)) {
                                if (CSTypeChecker.isCSInterface(iface)) {
                                    result.interfaces?.push(iface);
                                }
                            }

                            if (typeof iface !== 'object') throw new Error("The interface is not a object");

                            if (!iface || iface.type !== "interface") {
                                throw new Error(`Interface ${ifaceName} not found`);
                            }

                            if (!CSTypeChecker.isCSObject(result)) {
                                throw new TypeError(`Return is not an object for interface ${ifaceName}`);
                            }

                            if (!('props' in iface)) throw new TypeError("not props in interface");

                            for (let prop in iface.props) {
                                if (!(prop in result.object)) {
                                    throw new TypeError(
                                        interfaceError(ifaceName, `'${prop}' is not in the class that implements the interface`)
                                    );
                                }

                                let expectedType = iface.props[prop];
                                let value = result.object[prop];

                                if (expectedType.startsWith('IFunctor(')) {
                                    if (!(CSTypeChecker.isCSFunction(value) || CSTypeChecker.isCSUserFunction(value)))
                                        return false;
                                }


                                if (expectedType === "number" && typeof value !== "number") {
                                    throw new TypeError(`Property '${prop}' must be number`);
                                }

                                if (expectedType === "string" && typeof value !== "string") {
                                    throw new TypeError(`Property '${prop}' must be string`);
                                }
                            }
                        }
                    }

                    return result;
                }
                if (ex instanceof TypeError || ex instanceof RangeError) {
                    ex.message = `at \x1b[38;5;161mfunc\x1b[0m ${await evalExpr(callee, currentScope, true)}: (${ex.message})`;
                }
                throw ex;
            }
            return 'null';
        }

        if ('func' in callee && typeof callee.func == 'function') {
            let vale;
            vale = await callee.func(args, localScope);
            return vale;
        }

        console.error("No es función:", callee);

        return 'null' as ClaicyScript.String;
    }

    async function evalExpr(node: any, currentScope: any = scopea, mak = false): Promise<ClaicyScript.BaseAllValues> {
        if (node.type === "AnonymousFunction") {
            return {
                type: "userFunc",
                params: node.params,
                body: node.body
            };
        }
        
        if (node.type === "BinaryOp") {
            let left: any = await evalExpr(node.left, currentScope);
            let right: any = await evalExpr(node.right, currentScope);

            switch (node.operator) {
                case "==": return left == right;
                case ">": return left > right;
                case "<": return left < right;
            }
        }

        if (node.type === "Number") return node.value;

        if (node.type === "Identifier") {
            if (mak) return node.name;
            return globalSymbols[node.name] || currentScope[node.name];
        }

        if (node.type === "Member") {
            if (mak) return node.property;
            const prop = node.property as string;
            const obj = await evalExpr(node.object, currentScope);

            if (!CSTypeChecker.isCSObject(obj)) {
                throw new Error("Not an object");
            }
            if (typeof obj !== 'object') throw new Error("evalExpr can have a value as a not object on member");
            if (!('object' in obj && typeof obj.object == 'object' && obj.object !== null)) throw new Error("evalExpr can have a value as a not object on member");
            if (!(typeof node.property === 'string' || typeof node.property === 'number')) {
                throw new Error("invalid property");
            }
            if (obj.type === "obj" && obj.object !== null) {
                return obj.object[node.property as string];
            }
            return obj.object[node.property as string];
        }

        if (node.type === "String") return node.value;

        if (node.type === "Call" || node.type == 'CallMethod') {
            let callee = await evalExpr(node.callee, currentScope);
            let callme = [
                ...(node.type === 'CallMethod' ? [await evalExpr(node.parent, currentScope)] : [])
            ]

            if (CSTypeChecker.isCSObject(callee)) {
                if ('_functor_' in callee.object && (CSTypeChecker.isCSUserFunction(callee.object._functor_) || CSTypeChecker.isCSFunction(callee.object._functor_))) {
                    let evaluatedArgs = await Promise.all(
                        node.args.map((v:any) => evalExpr(v, currentScope))
                    );
                    evaluatedArgs = [...callme, callee, ...evaluatedArgs];

                    return await callFunc(callee.object._functor_, evaluatedArgs, currentScope)
                }
            }

            let evaluatedArgs = await Promise.all(
                node.args.map((v:any) => evalExpr(v, currentScope))
            );
            evaluatedArgs = [...callme, ...evaluatedArgs];

            return await callFunc(callee, evaluatedArgs, currentScope)
        }

        return Boolean();
    }

    async function recursiveInterprete(body: any, scope: CSObjectPropertys = scopea, globalSymbolsX = globalSymbols) {
        globalSymbols = globalSymbolsX;

        for (let stmt of body) {
            if (stmt.type === "ExprStmt") await evalExpr(stmt.expr, scope);
            if (stmt.type === 'classiDef') {
                let classiInfo: {
                    type: string;
                    classiName: any;
                    extend: any;
                    implTraits: any[];
                    methods: {
                        type: string;
                        name: string;
                        params: any[];
                        body: any[];
                    }[];
                } = stmt;
                let sabi: {
                    based: CSBaseAllValues;
                    functor: CSBaseAllValues;
                } | undefined = undefined;
                
                if (classiInfo.extend) {
                    let prototyperFuncer: CSBaseAllValues = 0;
                    for (const methd of classiInfo.methods) {
                        if (methd.name == '_functor_') {
                            prototyperFuncer = methd;
                            break;
                        }
                    }
                    prototyperFuncer = {
                        type: "userFunc",
                        params: (prototyperFuncer as ClaicyScript.UserFunction).params,
                        body: (prototyperFuncer as ClaicyScript.UserFunction).body,
                        //expectatives: methd.expectatives || []
                    };
                    sabi = {
                        based: await evalExpr(classiInfo.extend, scope),
                        functor: prototyperFuncer ?? 0
                    }
                }
                let value = CSApi.PrototypersCreator(sabi, globalSymbolsP);
                let valProto = value.object.prototype as CSObject;

                if (sabi) {
                    let v1 = (sabi.based as CSObject).object.prototype as CSObject;

                    /*for (const [k, v] of Object.entries(v1.object)) {
                        if (k !== '_functor_')
                        valProto.object[k] = v;
                    }*/
                }
                
                for (const methd of classiInfo.methods) {
                    if (classiInfo.extend !== null && methd.name == '_functor_') {
                        continue;
                    }
                    valProto.object[methd.name] = {
                        type: "userFunc",
                        params: methd.params,
                        body: methd.body,
                        //expectatives: methd.expectatives || []
                    };
                }
                scope[classiInfo.classiName] = value;
            }
            if (stmt.type === "Return") {
                let value = stmt.value
                    ? await evalExpr(stmt.value, scope)
                    : 0;

                throw new ReturnException(value);
            }
            if (stmt.type === 'For') {
                let inWhat = await evalExpr(stmt.inWhat, scope);
                let forVariable = stmt.variable;
                let forBody = stmt.body;

                if (
                    CSTypeChecker.isCSObject(inWhat) &&
                    '__claicySmarty' in inWhat.object&& 
                    CSTypeChecker.isCSObject(inWhat.object.__claicySmarty)
                ) {
                    // object binding
                    let claicySmarty: ClaicyScript.Object = inWhat.object.__claicySmarty;
                    if (
                        (CSTypeChecker.isCSUserFunction(claicySmarty.object.iterator) ||
                         CSTypeChecker.isCSFunction(claicySmarty.object.iterator)) &&
                        (CSTypeChecker.isCSUserFunction(claicySmarty.object.length) ||
                         CSTypeChecker.isCSFunction(claicySmarty.object.length))
                    ) {
                        // iterator necesary functions
                        let iteratorFn: ClaicyScript.UserFunction | ClaicyScript.Function = claicySmarty.object.iterator;
                        let lengthFn: ClaicyScript.UserFunction | ClaicyScript.Function = claicySmarty.object.length;

                        // index of the thing
                        let index: ClaicyScript.Number = 0;
                        while (index < (await callFunc(lengthFn, [inWhat], scope) as ClaicyScript.Number)) {
                            // the thing
                            let thingToAssign: ClaicyScript.BaseAllValues = await callFunc(iteratorFn, [inWhat, index], scope);
                            scope[forVariable as ClaicyScript.String] = thingToAssign as ClaicyScript.BaseAllValues;

                            await recursiveInterprete(forBody, scope, globalSymbolsX);
                            index++;
                        }
                    }
                }
            }
            if (stmt.type === "Interface") {
                let inter: ClaicyScript.Interface = {
                    type: "interface",
                    props: stmt.props,
                    name: stmt.name
                };
                for (let element of stmt.expectatives) {
                    if (CSTypeChecker.isCSInterface(globalSymbols[element])) 
                        Object.assign(inter.props, globalSymbols[element].props);
                }
                Object.assign(inter.props, stmt.props);
                globalSymbols[stmt.name] = inter;
            }
            if (stmt.type === "If") {
                let cond = await evalExpr(stmt.condition, scope);

                if (cond) {
                    await recursiveInterprete(stmt.body, scope);
                } else if (stmt.elseBody) {
                    await recursiveInterprete(stmt.elseBody, scope);
                }
            }

            if (stmt.type === "FunctionDecl") {
                scope[stmt.name] = {
                    type: "userFunc",
                    params: stmt.params,
                    body: stmt.body,
                    expectatives: stmt.expectatives || []
                };
            }

            if (stmt.type === "Class") {
                let classObj = {};
                scope[stmt.name] = {
                    type: "obj",
                    object: classObj
                };
                try { await recursiveInterprete(stmt.body, classObj); }
                catch (ex) {
                    if (ex instanceof TypeError || ex instanceof RangeError || ex instanceof Error) {
                        ex.message = errorAtCls(stmt.name, ex.message);
                    }
                    throw ex;
                }
                globalSymbols[stmt.name] = scope[stmt.name];
            }

            if (stmt.type === "VarDecl") {
                scope[stmt.name] = await evalExpr(stmt.value, scope);
            }
        }
    }

    if (makeOne) {
        return { evalExpr, recursiveInterprete, callFunc };
    }

    try { await recursiveInterprete(ast); }
    catch (ex) {
        if (ex instanceof TypeError || ex instanceof Error) {
            console.log('Error', ex)
        }
    }

    return scopea;
}
export function exportLibrary(isGlobal = false) {
    /**
```
var true: (extern 'js').boolean;
var false: (extern 'js').boolean;
var any;
var IInternal: (extern 'js').abstract;
var IJsList: (extern 'js').Array;
var IClaicyAst: unexplicable | unknown;
interface IStringMod {
    func _repr(this: ISelfLike): String;
    func _add(this: ISelfLike, other: ISelfLike): ISelfLike;
    func _div(this: ISelfLike, other: ISelfLike): ISelfLike;
    func replaceFirst(search: ISelfLike | String, replacer: ISelfLike | String): String;
    func replaceAll(search: ISelfLike | String, replacer: ISelfLike | String): String;
    func search(query: ISelfLike | String): Number;
    func subChain(start: Number, end: Number): String;
    func split(divider: ISelfLike | String): String;
}
classfunc String(v, modeable: Boolean | INone): String | IStringMod;
classfunc Number();
interface IArray {
    var items: IJsList;
}
classfunc Array() extends IArray;
interface IUserFunction extends IInternal {
    params: IJsList;
    body: IClaicyAst;
    expectatives: Array<IInterface>;
}
interface IFunctor extends IInternal {
    func(params: IJsList, scope: any): any;
}
var IFunction = IUserFunction | IFunctor;
interface InternalDocsStrictEnum {
    allowedValues: any;
    name: String;
    func(value: any): IFunction;
}
var Boolean: InternalDocsStrictEnum = InternalDocsStrictEnum(
    true, 
    false
);
interface IOperable {
    func _add(this: ISelfLike, other: ISelfLike | number): ISelfLike;
    func _sub(this: ISelfLike, other: ISelfLike | number): ISelfLike;
    func _mul(this: ISelfLike, other: ISelfLike | number): ISelfLike;
    func _div(this: ISelfLike, other: ISelfLike | number): ISelfLike;
}
var Numberic = Number | IOperable;
class Math {
    func add(a:Numberic, b:Numberic): Numberic;
    func sub(a:Numberic, b:Numberic): Numberic;
    func div(a:Numberic, b:Numberic): Numberic;
    func mul(a:Numberic, b:Numberic): Numberic;
    func boolAnd(a: IBooleable, b: IBooleable): Boolean;
    func boolNot(a: IBooleable, b: IBooleable): Boolean;
    func boolOr(a: IBooleable, b: IBooleable): Boolean;
}
interface ITypeToolsAndChecker {
    func valid(x: IDontKnowSelf): instanceof(x, ISelf);
}
interface IUserObject {
    func set($phantomArg:This,K:String,V:any): void;
    func get($phantomArg:This,K:String): any;
    func has($phantomArg:This,K:String): K in This;
}
func instanceof(x: any, y: IInterface): instanceof(x, y);
var IString: ITypeToolsAndChecker;
var INumber: ITypeToolsAndChecker;
var IBoolean: ITypeToolsAndChecker;
classfunc Object(): IUserObject;
func repr(x: any): String;
func print(...);
func exportToGlobal(name: String, value: any);
func notDefined(name: String): Boolean;
func undef(name: String);
```
     */
    function makerInterfacesFunctorsDescriptors(params: [string, string][], typa: string) {
        return 'IFunctor(' + ((params as [string, string][]).map(([name, typea]) => name + ':' + `${CSKeyreprScheme.identifiers}` + typea + "\x1b[0m").join(', ')) + '): ' + `${CSKeyreprScheme.identifiers}` + typa + CSKeyreprScheme.zeroReset;
    }
    /** @type {CSObjectPropertys} */
    let globalSymbols: CSObjectPropertys = {};
    globalSymbols.true = true;
    globalSymbols.false = false;
    globalSymbols.IString = {type: 'obj', object: {
       valid: {type: 'func', func: (params: ClaicyScript.CallbackParams) => {
            return typeof params[0] === 'string';
       }} 
    }};
    globalSymbols.IObject = {type: 'obj', object: {
       valid: {type: 'func', func: (params: ClaicyScript.CallbackParams) => {
            return CSTypeChecker.isCSObject(params[0]);
       }} 
    }};
    globalSymbols.INumber = {type: 'obj', object: {
       valid: {type: 'func', func: (params: ClaicyScript.CallbackParams) => {
            return typeof params[0] === 'number';
       }} 
    }};
    globalSymbols.IBoolean = {type: 'obj', object: {
       valid: {type: 'func', func: (params: ClaicyScript.CallbackParams) => {
            return typeof params[0] === 'boolean';
       }} 
    }};
    globalSymbols.IOperable = {type: 'interface', name: 'IOperable', props: {
        _add: makerInterfacesFunctorsDescriptors([
            ['this', 'ISelfLike'],
            ['other', 'ISelfLike | number'],
        ], 'ISelfLike'),
        _sub: makerInterfacesFunctorsDescriptors([
            ['this', 'ISelfLike'],
            ['other', 'ISelfLike | number'],
        ], 'ISelfLike'),
        _mul: makerInterfacesFunctorsDescriptors([
            ['this', 'ISelfLike'],
            ['other', 'ISelfLike | number'],
        ], 'ISelfLike'),
        _div: makerInterfacesFunctorsDescriptors([
            ['this', 'ISelfLike'],
            ['other', 'ISelfLike | number'],
        ], 'ISelfLike'),
    }}
    globalSymbols.IFunction = {type: 'interface', name: 'IFunction', props: {
        '@imagic': 'IFunctionValider'
    }}
    /** represents a array a list for store things or others lists */
    globalSymbols.Array = {type: 'func', func: (params: ClaicyScript.CallbackParams) => ({
        type: 'array',
        items: params
    } as ClaicyScript.Array)};
    /** represents a documentation strict enum */
    globalSymbols.InternalDocsStrictEnum = {type: 'func', func: (params: ClaicyScript.CallbackParams) => {
        if (typeof params[0] !== 'string')
            throw new TypeError(errorAtCls("InternalDocsStrictEnum", "error on create the enum"));
        let enumName = params[0];
        if (!CSTypeChecker.isCSArray(params[1]))
            throw new TypeError(errorAtCls("InternalDocsStrictEnum", "error on create the enum"));
        let allowedValues = params[1].items;

        return createEnum(enumName, allowedValues) as ClaicyScript.Function;
    }};
    /** gets the representation of a thing */
    globalSymbols.reprBare = {type: 'func', func: async (params: ClaicyScript.CallbackParams, scope: CSObjectPropertys = {}) => {
        let ignoreReprMethods = params[0] ?? false;
        let solveToString: (thing: any, re?: boolean, tabs?: number) => Promise<string> = async (thing: any, re=false, tabs=0) => {
            let tabulated = "   ".repeat(tabs);
            if (typeof thing === "undefined" || thing == null) {
                return `${CSKeyreprScheme.identifiers}INone${CSKeyreprScheme.zeroReset}`;
            }
            if (Array.isArray(thing)) {
                return "[" + (await Promise.all(
                    thing.map(v => solveToString(v, true, tabs))
                )).join(",") + "]";
            }
            if (CSTypeChecker.isCSArray(thing)) {
                return await solveToString(thing.items);
            }
            if (CSTypeChecker.isCSInterface(thing)) {
                let header = interfaceRep(thing.name || '') + ' {';
                let props = thing.props;
                let reprProps = Object.entries(props as Record<string, string>).map(([k, v]) => {
                    if (v.startsWith('IFunctor(')) 
                        return `${CSKeyreprScheme.keywordsColor}func${CSKeyreprScheme.zeroReset} ${CSKeyreprScheme.propertys}${k == '_functor_' ? '' : k}${CSKeyreprScheme.zeroReset}${v.substring(8)};`
                    return `${CSKeyreprScheme.keywordsColor}var${CSKeyreprScheme.zeroReset} ${k}: ${CSKeyreprScheme.identifiers}${v}${CSKeyreprScheme.zeroReset};`;
                })
                return header + '\n' + (reprProps.map(v => tabulated + '   ' + v).join('\n')) + `${CSKeyreprScheme.zeroReset}` + '\n' + tabulated + '}';
            }
            if (CSTypeChecker.isCSFunction(thing) || CSTypeChecker.isCSUserFunction(thing)) {
                return `${CSKeyreprScheme.keywordsColor}func${CSKeyreprScheme.zeroReset}(...)`
            }
            if (CSTypeChecker.isCSObject(thing)) {
                if ('_repr' in thing.object && (
                    CSTypeChecker.isCSUserFunction(thing.object._repr) ||
                    CSTypeChecker.isCSFunction(thing.object._repr) && !ignoreReprMethods
                )) {
                    let functorRepr = thing.object._repr;
                    let fnRun = (await run([], {}, true)).callFunc;

                    return (await fnRun(functorRepr, [thing], scope)) as string;
                }
                let inta = thing.interfaces ?? [];
                let mv = inta.map(v => {
                    return interfaceRep(v.name ?? 'anonymus');
                });
                let nat = (
                    mv.length == 0 ? '' :
                    mv.length == 1 ? mv[0] + ' ' :
                    ('(' + mv.join(', ') + ')') + ' '
                )

                let description = `${CSKeyreprScheme.identifiers}Object${CSKeyreprScheme.zeroReset} ${nat}{\n`;
                for (const K in thing.object) {
                    description += tabulated + '   ' + (K !== '_functor_' ? (CSKeyreprScheme.propertys + K + CSKeyreprScheme.zeroReset) + ': ' : '') + await solveToString(thing.object[K], true, tabs+1) + ";\n";
                }
                description += tabulated + "}";
                return description;
            }
            return ((typeof thing === 'string' && re) ? CSKeyreprScheme.strings + "'" : '') + String(thing) + ((typeof thing === 'string' && re) ? "'" + CSKeyreprScheme.zeroReset : '');
        }; 
        const result = await solveToString(params[1]);

        return result;
    }}
    globalSymbols.repr = { type: 'func', func: async (params: ClaicyScript.CallbackParams, scope) => {
        return (globalSymbols.reprBare as ClaicyScript.Function).func([false, params[0]]);
    } }
    /** prints one or varius values */
    globalSymbols.print = {type: 'func', func: async (params: ClaicyScript.CallbackParams) => {
        console.log(...(await Promise.all(
                    params.map(v => (globalSymbols.repr as ClaicyScript.Function).func([v])))
                ));
        return 0 as ClaicyScript.Number;
    }};
    const casterForUserFast = async (search: string, params: ClaicyScript.CallbackParams, scope?: CSObjectPropertys) =>{
        const [a, b] = params;

        if (CSTypeChecker.isCSObject(a)) {
            let fun = a.object[search] ?? Boolean(false);
            let fnRun = (await run([], {}, true)).callFunc;

            if ((CSTypeChecker.isCSFunction(fun) || CSTypeChecker.isCSUserFunction(fun)) && typeof scope === 'object') {
                return await fnRun(fun, params, scope);
            }
        }

        return null;
    }

    /** class for Math operations */
    globalSymbols.Math = {type: "obj", object: {
        add: {type: 'func', func: async (params: ClaicyScript.CallbackParams, scope) => {
            const [a, b] = params;

            const ab = await casterForUserFast('_add', params, scope);;
            if (ab !== null)
                return ab;

            // the two are numbers
            if (typeof a === 'number' && typeof b === 'number') return a + b as ClaicyScript.Number;
            // the two are strings
            if (typeof a === 'string' && typeof b === 'string') return a + b as ClaicyScript.String;

            throw new TypeError("Math.add expects number or string");
        }},
        sub: {type: 'func', func: async (params: ClaicyScript.CallbackParams, scope) => {
            const [a, b] = params;

            const ab = await casterForUserFast('_sub', params, scope);;
            if (ab !== null)
                return ab;

            // the two are number
            if (typeof a === 'number' && typeof b === 'number') return a - b as ClaicyScript.Number;

            throw new TypeError("Math.sub expects number");
        }},
        div: {type: 'func', func: async (params: ClaicyScript.CallbackParams, scope) => {
            const [a, b] = params;

            const ab = await casterForUserFast('_div', params, scope);;
            if (ab !== null)
                return ab;

            // the two are numbers
            if (typeof a === 'number' && typeof b === 'number') return a / b as ClaicyScript.Number;

            throw new TypeError("Math.div expects number");
        }},
        mul: {type: 'func', func: async (params: ClaicyScript.CallbackParams, scope) => {
            const [a, b] = params;

            const ab = await casterForUserFast('_mul', params, scope);;
            if (ab !== null)
                return ab;

            // the two are number
            if (typeof a === 'number' && typeof b === 'number') return a * b as ClaicyScript.Number;

            throw new TypeError("Math.mul expects number");
        }},
        boolAnd: {type: 'func', func: (params: ClaicyScript.CallbackParams, scope) => {
            return params[0] && params[1];
        }},
        boolOr: {type: 'func', func: (params: ClaicyScript.CallbackParams, scope) => {
            return params[0] || params[1];
        }},
        greater: {type: 'func', func: (params: ClaicyScript.CallbackParams, scope) => {
            return params[0] > params[1];
        }},
        less: {type: 'func', func: (params: ClaicyScript.CallbackParams, scope) => {
            return params[0] < params[1];
        }},
        boolNot: {type: 'func', func: (params: ClaicyScript.CallbackParams, scope) => {
            return !params[0];
        }},
        equals: { type: 'func', func: (params: ClaicyScript.CallbackParams, scope) => {
            return params[0] == params[1];
        } }
    }};
    /** represents a boolean, a value that can be only true or false (deprecated) */
    globalSymbols.Boolean = createEnum('Boolean', [true, false]);
    /** represents a boolean, a value that can be only true or false */
    globalSymbols.boolean = globalSymbols.Boolean; // new method for create booleans
    /** represents a string, a value that contains text (deprecated) */
    globalSymbols.String = {type: 'func', func: (params: ClaicyScript.CallbackParams) => {
        if (params.length >= 2) {
            if (params[1] == true) {
                let str = params[0];
                let prep: CSObject = {type: 'obj', object: {
                    _repr: { type: 'func', func: () => str },
                    replaceFirst: {type: 'func', func: ([a, b]: ClaicyScript.CallbackParams) => String(str).replace(a as string, b as string)},
                    replaceAll: {type: 'func', func: ([a, b]: ClaicyScript.CallbackParams) => String(str).replaceAll(a as string, b as string)},
                    search: {type: 'func', func: ([a]: ClaicyScript.CallbackParams) => String(str).search(a as string)},
                    subChain: {type: 'func', func: ([start, end]: ClaicyScript.CallbackParams) => String(str).slice(Number(start), Number(end))},
                    split: {type: 'func', func: ([withW]: ClaicyScript.CallbackParams) => ({ type: 'array', items: String(str).split(String(withW)) })},
                    _add: {type: 'func', func: ([these, s]) => str + String(s)}
                }};
                prep.object._div = prep.object.split;
                return prep;
            }
        }
        return String(params[0]) as ClaicyScript.String;
    }}
    /** represents a string, a value that contains text */
    globalSymbols.string = globalSymbols.String; // new method for create strings
    /** represents a number, a value that can be counted, example 1, 2, 3, ... (deprecated) */
    globalSymbols.Number = {type: 'func', func: (params: ClaicyScript.CallbackParams) => {
        return Number(params[0]) as ClaicyScript.Number;
    }}
    /** represents a number, a value that can be counted, example 1, 2, 3 */
    globalSymbols.number = globalSymbols.Number; // new method for create numbers
    /** represents a object, the base of all the non binary values, a container that can be contain the things that you want */
    globalSymbols.Object = {
        type: 'func', func: (params: ClaicyScript.CallbackParams, scope) => {
            if (params.length >= 1) {
                if (params[0] === 'class') {
                    /**
                    var Miclase = Object('class');
                    Miclase.prototype.set('miMetodo', func(this) {
                        print(this.algo);
                    });
                    Miclase.prototype.set('_functor_', func(this, a) {
                        this.set('algo', a);
                    });

                    var Miclase2p0 = Object('class', Miclase, func(this, a, b) {
                        super(this, a);
                        this.set('ki', b);
                    });
                    Miclase2p0.prototype.set('miMetodo2', func(this) {
                        print(this.ki);
                    });

                    var miInstancia = Miclase('abc');
                    var miInstancia2 = Miclase2p0('abc', 'def');

                    miInstancia:miMetodo();

                    miInstancia2:miMetodo();
                    miInstancia2:miMetodo2();
                     */
                    return CSApi.PrototypersCreator(
                        {based: params[1],functor: params[2]}, globalSymbols
                    );
                }
            }
            return CSApi.newObject();
        }
    }
    /** exports a value to the global variables */
    globalSymbols.exportToGlobal = {type: 'func', func: (params: ClaicyScript.CallbackParams) => {
        let exportAs = params[0];
        let exportValue = params[1];
        if (typeof exportAs !== 'string')
            throw new SyntaxError(errorAtCls("InternalNamespace", "trying to get a invalid var name"))
        globalSymbols[exportAs] = exportValue;
        return 0 as ClaicyScript.Number;
    }}
    /** if a thing are not defined */
    globalSymbols.notDefined = {type: 'func', func: (params: ClaicyScript.CallbackParams) => {
        if (typeof params[0] !== 'string')
            throw new SyntaxError(errorAtCls("InternalNamespace", "trying to get a invalid var name"))

        let exportAs = params[0];
        return !(exportAs in globalSymbols);
    }}
    /** undefine a thing */
    globalSymbols.undef = {type: 'func', func: (params: ClaicyScript.CallbackParams) => {
        if (typeof params[0] !== 'string')
            throw new SyntaxError(errorAtCls("InternalNamespace", "trying to get a invalid var name"))
        delete globalSymbols[params[0]];
        return 0 as ClaicyScript.Number;
    }}
    /** get a variable */
    globalSymbols.getVar = {type: 'func', func: (params: ClaicyScript.CallbackParams) => {
        let exportAs = params[0];
        if (typeof exportAs !== 'string')
            throw new SyntaxError(errorAtCls("InternalNamespace", "trying to get a invalid var name"))
        return globalSymbols[exportAs];
    }}
    globalSymbols.getGlobal = {type: 'func', func: (params: ClaicyScript.CallbackParams) => {
        return {
            type: 'obj',
            object: globalSymbols
        }
    }}
    globalSymbols.random = {type: 'func', func: (params: ClaicyScript.CallbackParams) => {
        return Math.random();
    }}
    globalSymbols.throw = {type: 'func', func: async (params: ClaicyScript.CallbackParams) => {
        const results = await Promise.all(
            params.map(p =>
                (globalSymbols.reprBare as ClaicyScript.Function)
                    .func([false, p])
            )
        );
        throw results;
        return 0;
    }}
    /** check if a thing is a instance of a thing */
    globalSymbols.instanceof = {type: 'func', func: (params: ClaicyScript.CallbackParams) => {
        return CSApi.isInstance(params[0], params[1]);
    }};

    return globalSymbols;
}
export async function exportFullLib() {
    let glib = exportLibrary();
    async function robond(code: string, g: CSObjectPropertys) {
        let n = await run(parse(tokenize(code)), g);
        for (const [k, v] of Object.entries(n)) {
            g[k] = v;
        }
        return n;
    }
    await robond(`interface IList {
        var length: number;
        func push(this:IList, item): void;
        func pop(this:IList): any;
        func map(this:IList, each:anyFunc): IList;
    }

    // List function for extends the Array
    classfunc List() extends IList {
        var object = Object();
        var __claicySmarty = Object();

        object.set("length", 0);

        object.set("push", func(object2, item) {
            object2.set(repr(object2.length), item);
            object2.set("length", Math.add(object2.length, 1));
        });
        object.set("pop", func(object2) {
            object2.set("length", Math.sub(object2.length, 1));
            return object2.get(repr(object2.length));
        });

        object.set("map", func(object2, fn) {
            var net = List();
            var prop = Object();
            prop.set("index", 0);

            for v in object2 {
                net.push(net, fn(v, prop.index));
                prop.set("index", Math.add(prop.index, 1));
            }

            return net;
        });

        __claicySmarty.set("iterator", func(object2,index) {
            return object2.get(repr(index));
        });
        __claicySmarty.set("length", func(object2) {
            return object2.length;
        });
        object.set("__claicySmarty",__claicySmarty);

        for v in arguments {
            object.push(object, v);
        }

        return object;
    }`, glib)

    return glib;
}
//