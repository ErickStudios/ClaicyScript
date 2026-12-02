const { argv, cwd } = require("node:process");
const ClaicyLang = require("./ClaicyScriptCompiled/ClaicyScriptPacked.js");
const readline = require('node:readline/promises');
const path = require("node:path");
const fs = require("node:fs");

let args = argv.slice(2);
let dirfile = args[0] ? path.resolve(cwd(), args[0]) : null;
let cwda = dirfile ? path.dirname(dirfile) : cwd();

// Configuration for ClaicyScript REPL
var rl = readline.createInterface({ input: process.stdin, output: process.stdout });

async function x() {
var env = await ClaicyLang.exportFullLib();

// Warpper for code env
function warpClaicy(code) {
    return ClaicyLang.parse(ClaicyLang.tokenize(code));
}

function makerInterfacesFunctorsDescriptors(params, typa) {
    return 'IFunctor(' + (params.map(([name, typea]) => name + ':' + "\x1b[38;5;194m" + typea + "\x1b[0m").join(', ')) + '): ' + typa;
}

function validerStrictly(object) {
    if (object.interfaces) {
        for (const i of object.interfaces) {
            if (!ClaicyLang.CSApi.isInstance(object, i))
                throw new Error('the creator of that dont remember some method');
        }
    }

    return object;
}

env.import = {type:'func', async func([moduleName]) {
    if (moduleName == 'fs' || moduleName == 'clay::fs') {
        let ModuleExporting = new ClaicyLang.CSApi.ClaicyObject();

        // fs.writeFile(name: String, content: String): INone;
        ModuleExporting.append('writeFile', new ClaicyLang.CSApi.ClaicyFunctor((scope, name, content) => {
            fs.writeFileSync(name, content, 'ascii');
            return true;
        }));
        // fs.readFile(name: String): String;
        ModuleExporting.append('readFile', new ClaicyLang.CSApi.ClaicyFunctor((scope, name) => {
            return fs.readFileSync(name, 'ascii')
        }));
        // fs.existsFile(name: String): Boolean;
        ModuleExporting.append('existsFile', new ClaicyLang.CSApi.ClaicyFunctor((scope, name) => {
            return fs.existsSync(name, 'ascii')
        }));

        return ModuleExporting.build();
    }
    if (moduleName == 'readline' || moduleName == 'clay::readline') {
        let ModuleExporting = new ClaicyLang.CSApi.ClaicyObject();

        // readline.request(question: String): String;
        ModuleExporting.append('request', new ClaicyLang.CSApi.ClaicyFunctor(async (scope, question) => {
            return await rl.question(question);
        }))

        return ModuleExporting.build();
    }
    if (moduleName == 'flatlist' || moduleName == 'clay::flatlist') {
        let ModuleExporting = new ClaicyLang.CSApi.ClaicyObject();

        // interface IArrayBuffer {}
        let IArrayBuffer = new ClaicyLang.CSApi.ClaicyInterface('IArrayBuffer');
        IArrayBuffer.addTraitExpectative('ITEM_SIZE', 'number'); // var ITEM_SIZE: number;
        IArrayBuffer.addTraitExpectative('length', 'number'); // var length: number;
        // func slice(start: Number | IIndexLike, end: Number | IIndexLike): ISelfLike;
        IArrayBuffer.addTraitExpectative('slice', new ClaicyLang.CSApi.ClaicyFunctorProto([
            ['start', 'number | IIndexLike'],
            ['end', 'number | IIndexLike'],
        ], 'ISelfLike'));
        // func at(start: Number | IIndexLike): Number;
        IArrayBuffer.addTraitExpectative('at', new ClaicyLang.CSApi.ClaicyFunctorProto([
            ['position', 'number | IIndexLike'],
        ], 'number'));

        // interface IBufferLike extends IArrayBuffer
        let IBufferLike = new ClaicyLang.CSApi.ClaicyInterface(IArrayBuffer);
        IBufferLike.name = 'IBufferLike';
        // func set(position: number | IIndexLike, value: number & ISelfSizeof): INone;
        IBufferLike.addTraitExpectative('set', new ClaicyLang.CSApi.ClaicyFunctorProto([
            ['position', 'number | IIndexLike'],
            ['value', 'number & ISelfSizeof']
        ], 'number'));

        let BuildedIArrayBuffer = IArrayBuffer.build();
        let BuildedIBufferLike = IBufferLike.build();

        ModuleExporting.append('IArrayBuffer', BuildedIArrayBuffer);
        ModuleExporting.append('IBufferLike', BuildedIBufferLike);

        // interface IValidBufferSizeof extends InternalDocsStrictEnum {}
        let IValidBufferSizeof = ClaicyLang.createEnum('IValidBufferSizeof', [
            1,2,4,8
        ]); ModuleExporting.append('IValidBufferSizeof', IValidBufferSizeof);
        // classfunc ArrayBuffer(a: number | Array | IArrayBuffer): IArrayBuffer; 
        let ArrayBufferClaicy = new ClaicyLang.CSApi.ClaicyFunctor((scope, ps1, sizeof) => {
            let arrayDefault;
            let bytesSize = sizeof;

            if (ClaicyLang.CSTypeChecker.isCSArray(ps1)) {
                arrayDefault = ps1.items;
            }
            else if (ClaicyLang.CSTypeChecker.isCSAny(ps1) && ClaicyLang.CSApi.isInstance(ps1, IArrayBuffer.build())) {
                arrayDefault = ps1.object.__array__;
                bytesSize = ps1.object.ITEM_SIZE;
            }

            let len = arrayDefault?.length ?? ps1;

            let obj = new ClaicyLang.CSApi.ClaicyObject();

            const bytesSize_valid = IValidBufferSizeof.func([bytesSize]);

            const cls = {
                1: Uint8Array,
                2: Uint16Array,
                4: Uint32Array,
                8: BigUint64Array
            };

            if (!Number.isSafeInteger(len) || len < 0) {
                throw new TypeError('Invalid buffer length');
            }

            const TypedArray = cls[bytesSize_valid];
            const buffer_array_internal = arrayDefault !== undefined
                            ? new TypedArray(arrayDefault)
                            : new TypedArray(len);

            obj.append('__ctr__', ArrayBufferClaicy);
            obj.append('ITEM_SIZE', bytesSize_valid);
            obj.append('length', len);
            obj.append('slice', new ClaicyLang.CSApi.ClaicyFunctor((ctx, start, end) => {
                const o = ctx.privateThis;
                if (!(ClaicyLang.CSTypeChecker.isCSObject(o)))
                    return o;

                let functor = o.object?.__ctr__;
                let cat = await ((ClaicyLang.CSTypeChecker.isCSFunction(functor) ? functor : null) ?? ArrayBufferClaicy.build()).func([o]);
                
                if (ClaicyLang.CSTypeChecker.isCSObject(cat))
                    cat.object.__array__ = cat.object.__array__.slice(start, end);

                return cat;
            }));
            obj.append('at', new ClaicyLang.CSApi.ClaicyFunctor((ctx, index) => {
                const o = ctx.privateThis;
                if (!(ClaicyLang.CSTypeChecker.isCSObject(o)))
                    return o;

                return o.object.__array__.at(index);
            }));

            let oa = obj.build();
            oa.object.__array__ = buffer_array_internal;
            oa.interfaces = [BuildedIArrayBuffer]

            return validerStrictly(oa);
        });
        ModuleExporting.append('ArrayBuffer', ArrayBufferClaicy);
        // classfunc BufferLike
        let BufferLike = new ClaicyLang.CSApi.ClaicyFunctor((scope, ps1, sizeof) => {
            let cat = ArrayBufferClaicy.func(scope, ps1, sizeof);
            
            if (!(cat instanceof Promise) && ClaicyLang.CSTypeChecker.isCSObject(cat)) {
                let newPropertys = new ClaicyLang.CSApi.ClaicyObject(cat);
                let arr = cat.object.__array__;
                newPropertys.append('__ctr__', BufferLike.build());
                newPropertys.append('set', new ClaicyLang.CSApi.ClaicyFunctor((scope, index, item) => {
                    scope.privateThis.object.__array__[index] = item;
                    return true;
                }));
                let o = newPropertys.build();
                o.object.__array__ = arr;
                o.interfaces.push(IBufferLike.build());

                return validerStrictly(o);
            }
        })
        ModuleExporting.append('BufferLike', BufferLike);

        return ModuleExporting.build();
    }
    else if (moduleName == 'meta' || moduleName == 'clay::meta') {
        let ModuleExporting = new ClaicyLang.CSApi.ClaicyObject();

        // interface IMeta { ... } & type IMeta = String;
        let IMeta = new ClaicyLang.CSApi.ClaicyObject();
        IMeta.append('_functor_', new ClaicyLang.CSApi.ClaicyFunctor((f, nat, name) => {
            if (name == 'import.meta') return cwda;
            if (name == 'this.meta') return dirfile ?? 'clay::tmp::repl.clay';
            return path.join(cwda, (name.endsWith('.clay') ? name : name + '.clay').replaceAll('/', path.sep));
        }));
        // var cwd: IMeta;
        IMeta.append('cwd', cwda);
        IMeta.append('args', {type: 'array', items: argv});

        ModuleExporting.append('IMeta', IMeta);
        return ModuleExporting.build();
    }
    const fs = require("node:fs");
    const modu = fs.readFileSync(path.join(cwda, (moduleName.endsWith('.clay') ? moduleName : moduleName + '.clay').replaceAll('/', path.sep)), 'ascii');
    const a = await ClaicyLang.run(warpClaicy(modu), env);
    const bc = a.Module;

    if (
        ClaicyLang.CSTypeChecker.isCSObject(bc) && 
        ClaicyLang.CSTypeChecker.isCSObject(bc.object.Exports)
    ) {
        return bc.object.Exports;
    }

    return { type: 'obj', object: {} }
}};

async function startRepl() {
    console.log('ClayNode.clay - ClaicyScript REPL')
    try {
        while (true) {
            let line = await rl.question("> ");
            if (line.trim() === ".exit") {
                break;
            }
            if (line.trim() === '')
                continue;
            if (!line.trim().endsWith(';')) { 
                let aka = line.trim();

                if (
                    !aka.startsWith('var ') &&
                    !aka.startsWith('class ') &&
                    !aka.startsWith('interface ') &&
                    !aka.startsWith('classfunc ')
                )
                    line = "var _tmpex = " + line + ";";
            }
            try {
                const ast = warpClaicy(line);
                const ex = await ClaicyLang.run(ast, env);
                const count = Object.entries(ex ?? {}).length;
                if (count === 0) {
                    console.log(await env.repr.func([undefined]));
                }
                else {
                    for (const [k, v] of Object.entries(ex)) {
                        console.log((count != 1 ? `${k}:` : '') + await env.repr.func([v]));
                    }
                }
                for (const [k, v] of Object.entries(ex)) {
                    if (k !== '_tmpex') env[k] = v;
                }
            }
            catch (err) {
                console.error("\x1b[38;5;203mError:\x1b[0m", err.message);
            }
        }
    }
    finally {
        rl.close();
    }
}

if (args.length >= 1) {
    var varveria = fs.readFileSync(dirfile, 'ascii');
    await ClaicyLang.run(warpClaicy(varveria), env);
}
else void startRepl();
}
void x()