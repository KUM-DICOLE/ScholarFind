import {Controller} from 'react-hook-form'

export default function ControllerInstance(props){
    const {label, name, control} = props
    return(
        <Controller
           name= {name}
           control = {control}
           render={({
               field: {onChange, value},
               fieldState: {error},
               TextField: TextField,
            //    formState: {isSubmitting},     
           }) => (
                <TextField
                    id='outlined-basic'
                    onChange={onChange}
                    value={value}
                    label={label}
                    variant='outlined'
                    className='form-control'
                    error={!!error}
                    helperText={error ? error.message : null}
                />
           )}
        />
    )
}